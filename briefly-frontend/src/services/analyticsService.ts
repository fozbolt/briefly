import { Platform } from 'react-native';
import { storageGetItem, storageSetItem, storageRemoveItem } from './storage';
import { postJson } from './http';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AnalyticsEventName =
  | 'app_open'
  | 'digest_generated'
  | 'digest_delivered'
  | 'digest_viewed'
  | 'digest_item_opened'
  | 'item_read_time'
  | 'item_saved'
  | 'category_enabled'
  | 'category_disabled'
  | 'push_opened'
  | 'curiosity_item_opened';

export interface AnalyticsEvent {
  event_name: AnalyticsEventName;
  user_id: string;
  timestamp: string;
  session_id: string;
  device_type: string;
  app_version: string;
  country: string;
  properties: Record<string, unknown>;
  /** Internal fingerprint for dedup — not sent to backend. */
  _fp?: string;
}

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------

const QUEUE_KEY = 'briefly.analytics.queue.v1';
const CONSENT_KEY = 'briefly.analytics.consent.v1';
const PSEUDO_ID_KEY = 'briefly.analytics.pseudoid.v1';

// ---------------------------------------------------------------------------
// Limits
// ---------------------------------------------------------------------------

/** Max events kept in the queue — oldest events are dropped beyond this. */
const MAX_QUEUE_SIZE = 1_000;

/** Max events sent in a single API request. */
const BATCH_SIZE = 50;

/** Base interval between persist writes to storage. */
const PERSIST_INTERVAL_MS = 30_000;

/** Max consecutive flush failures before we stop retrying. */
const MAX_BACKOFF_EXPONENT = 7; // 2^7 × 5s = ~10 min max backoff

/** Base delay for exponential backoff (ms). */
const BACKOFF_BASE_MS = 5_000;

// ---------------------------------------------------------------------------
// App version (read once from app.json at bundle time)
// ---------------------------------------------------------------------------

let APP_VERSION = '1.0.0';
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const appJson = require('../../app.json');
  APP_VERSION = appJson?.expo?.version ?? '1.0.0';
} catch {
  // fallback
}

// ---------------------------------------------------------------------------
// Country / region (best-effort from expo-localization)
// ---------------------------------------------------------------------------

function getCountryCode(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { getLocales } = require('expo-localization');
    const locales = getLocales();
    return locales?.[0]?.regionCode ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

// ---------------------------------------------------------------------------
// Simple UUID-like generator (no crypto dependency needed)
// ---------------------------------------------------------------------------

function generateId(): string {
  const s4 = () =>
    Math.floor((1 + Math.random()) * 0x10000)
      .toString(16)
      .substring(1);
  return `${s4()}${s4()}-${s4()}-${s4()}-${s4()}-${s4()}${s4()}${s4()}`;
}

// ---------------------------------------------------------------------------
// Module-level state
// ---------------------------------------------------------------------------

let pseudoUserId = '';
let sessionId = generateId();
let consentGranted = false;
let initialized = false;
let eventQueue: AnalyticsEvent[] = [];
let persistTimer: ReturnType<typeof setTimeout> | null = null;

/** Consecutive flush failures — drives exponential backoff. */
let consecutiveFailures = 0;

/** Scheduled backoff retry timer. */
let backoffTimer: ReturnType<typeof setTimeout> | null = null;

/** Whether a rate-limit toast has already been shown for the current backoff cycle. */
let rateLimitToastShown = false;

/** Callback to notify the UI about rate-limit hits. Set via onRateLimited(). */
let rateLimitCallback: ((message: string) => void) | null = null;

/** Set of recent event fingerprints for dedup (cleared on flush). */
const recentFingerprints = new Set<string>();

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function loadOrCreatePseudoId(): Promise<string> {
  const existing = await storageGetItem(PSEUDO_ID_KEY);
  if (existing && existing.length > 0) {
    return existing;
  }
  const newId = generateId();
  await storageSetItem(PSEUDO_ID_KEY, newId);
  return newId;
}

async function loadConsentState(): Promise<boolean> {
  const raw = await storageGetItem(CONSENT_KEY);
  if (raw === null) {
    // Default to true for Phase 1 prototype — will add consent UI later
    return true;
  }
  return raw === 'true';
}

async function persistQueue(): Promise<void> {
  try {
    // Only persist up to MAX_QUEUE_SIZE events
    const toPersist = eventQueue.slice(0, MAX_QUEUE_SIZE);
    await storageSetItem(QUEUE_KEY, JSON.stringify(toPersist));
  } catch {
    // Storage write failed — events stay in memory
  }
}

async function restoreQueue(): Promise<AnalyticsEvent[]> {
  try {
    const raw = await storageGetItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Cap restored queue to MAX_QUEUE_SIZE
    return parsed.slice(0, MAX_QUEUE_SIZE);
  } catch {
    return [];
  }
}

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    void persistQueue();
  }, PERSIST_INTERVAL_MS);
}

/** Generate a fingerprint for dedup: event_name + timestamp + first property key. */
function fingerprint(event: AnalyticsEvent): string {
  const propKey = Object.keys(event.properties)[0] ?? '';
  return `${event.event_name}:${event.timestamp}:${propKey}`;
}

function buildBaseFields(): Omit<AnalyticsEvent, 'properties'> {
  return {
    event_name: 'app_open', // placeholder, overwritten by caller
    user_id: pseudoUserId,
    timestamp: new Date().toISOString(),
    session_id: sessionId,
    device_type: Platform.OS,
    app_version: APP_VERSION,
    country: getCountryCode(),
  };
}

/** Schedule a backoff retry after flush failure. */
function scheduleBackoffRetry(): void {
  if (backoffTimer) return;
  const delay =
    BACKOFF_BASE_MS *
    Math.pow(2, Math.min(consecutiveFailures - 1, MAX_BACKOFF_EXPONENT)) *
    (0.5 + Math.random() * 0.5); // jitter

  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.debug(
      `[Analytics] Backoff retry in ${Math.round(delay / 1000)}s (failure #${consecutiveFailures})`,
    );
  }

  backoffTimer = setTimeout(() => {
    backoffTimer = null;
    void flush();
  }, delay);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Register a callback that fires when the analytics API returns 429.
 * The callback receives a user-facing message string.
 * Only fires once per backoff cycle to avoid spamming the user.
 * Returns an unsubscribe function.
 */
export function onRateLimited(cb: (message: string) => void): () => void {
  rateLimitCallback = cb;
  return () => {
    if (rateLimitCallback === cb) {
      rateLimitCallback = null;
    }
  };
}

/**
 * Initialize analytics. Call once on app startup (App.tsx).
 * Loads pseudonymous user id, consent state, and restores queued events.
 */
export async function initAnalytics(): Promise<void> {
  if (initialized) return;
  pseudoUserId = await loadOrCreatePseudoId();
  consentGranted = await loadConsentState();
  const restored = await restoreQueue();
  eventQueue = restored;
  initialized = true;
}

/**
 * Set GDPR analytics consent.
 * When false, track() becomes a no-op.
 */
export async function setAnalyticsConsent(granted: boolean): Promise<void> {
  consentGranted = granted;
  await storageSetItem(CONSENT_KEY, String(granted));
  if (!granted) {
    eventQueue = [];
    recentFingerprints.clear();
    await storageRemoveItem(QUEUE_KEY);
  }
}

/**
 * Check current consent state.
 */
export async function hasAnalyticsConsent(): Promise<boolean> {
  return consentGranted;
}

/**
 * Track an analytics event.
 * No-op if consent is not granted or analytics is not initialized.
 * Drops events if the queue is at capacity.
 */
export function track(
  eventName: AnalyticsEventName,
  properties: Record<string, unknown> = {},
): void {
  if (!initialized || !consentGranted) return;

  const event: AnalyticsEvent = {
    ...buildBaseFields(),
    event_name: eventName,
    properties,
  };

  // Dedup: skip if we've seen this fingerprint recently
  const fp = fingerprint(event);
  if (recentFingerprints.has(fp)) {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.debug('[Analytics] Dedup skip:', eventName);
    }
    return;
  }
  recentFingerprints.add(fp);
  event._fp = fp;

  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.debug('[Analytics]', eventName, properties);
  }

  // Enforce queue size limit — drop oldest events
  if (eventQueue.length >= MAX_QUEUE_SIZE) {
    const dropped = eventQueue.length - MAX_QUEUE_SIZE + 1;
    eventQueue.splice(0, dropped);
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.warn(`[Analytics] Queue full, dropped ${dropped} oldest events`);
    }
  }

  eventQueue.push(event);

  // Flush to backend when batch size reached, otherwise persist locally
  if (eventQueue.length >= BATCH_SIZE) {
    void flush();
  } else {
    schedulePersist();
  }
}

/**
 * Flush queued events to the backend.
 * Uses exponential backoff with jitter on failure.
 */
export async function flush(): Promise<void> {
  if (eventQueue.length === 0) return;

  // Take a batch (up to BATCH_SIZE)
  const batch = eventQueue.slice(0, BATCH_SIZE);

  // Strip internal _fp field before sending
  const payload = batch.map(({ _fp, ...rest }) => rest);

  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.debug(`[Analytics] Flushing ${payload.length} events`);
  }

  if (API_BASE_URL) {
    try {
      await postJson<{ accepted: number; dropped: number }>(
        `${API_BASE_URL}/analytics/events`,
        { events: payload },
      );
      // Success — remove sent events from queue
      eventQueue.splice(0, batch.length);
      // Clear fingerprints for sent events
      for (const evt of batch) {
        if (evt._fp) recentFingerprints.delete(evt._fp);
      }
      consecutiveFailures = 0;
      rateLimitToastShown = false;
      await storageRemoveItem(QUEUE_KEY);

      // If there are more events, flush again
      if (eventQueue.length >= BATCH_SIZE) {
        void flush();
      }
      return;
    } catch (err) {
      consecutiveFailures++;

      // Detect HTTP 429 (rate limit) and notify the UI once per backoff cycle
      const is429 =
        err instanceof Error && err.message.includes('HTTP 429');
      if (is429 && !rateLimitToastShown && rateLimitCallback) {
        rateLimitToastShown = true;
        rateLimitCallback('Too many requests. Retrying shortly\u2026');
      }

      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.warn(
          `[Analytics] Flush failed (attempt ${consecutiveFailures}), will retry with backoff`,
          err,
        );
      }
      // Schedule retry with exponential backoff + jitter
      scheduleBackoffRetry();
      return;
    }
  }

  // No backend configured — just clear
  eventQueue = [];
  recentFingerprints.clear();
  await storageRemoveItem(QUEUE_KEY);
}

/**
 * Generate a new session ID. Call on app foreground after background.
 */
export function resetSession(): void {
  sessionId = generateId();
}

/**
 * Get queued events (for debugging/testing).
 */
export function getQueuedEvents(): AnalyticsEvent[] {
  return [...eventQueue];
}

/**
 * Clear all analytics data (for testing or account deletion).
 */
export async function clearAnalytics(): Promise<void> {
  eventQueue = [];
  recentFingerprints.clear();
  pseudoUserId = '';
  sessionId = generateId();
  consentGranted = false;
  initialized = false;
  consecutiveFailures = 0;
  rateLimitToastShown = false;
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (backoffTimer) {
    clearTimeout(backoffTimer);
    backoffTimer = null;
  }
  await storageRemoveItem(QUEUE_KEY);
  await storageRemoveItem(CONSENT_KEY);
  await storageRemoveItem(PSEUDO_ID_KEY);
}
