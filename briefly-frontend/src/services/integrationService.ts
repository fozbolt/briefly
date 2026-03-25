import type { Email, UnreadMessage } from '../types';
import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';
import {
  getProviderCredentials,
  type ProviderCredentials,
} from './integrationCredentialsService';
import { getPublicAppConfig, type PublicAppConfig } from './appConfigService';
import {
  secureStoreGetItem,
  secureStoreRemoveItem,
  secureStoreSetItem,
} from './secureStorage';

const INTEGRATIONS_KEY = 'briefly.integrations.v1';
const INTEGRATION_TOKENS_KEY = 'briefly.integrations.tokens.v1';

export type IntegrationProvider = 'gmail' | 'outlook' | 'slack' | 'messenger' | 'linkedin';

export interface IntegrationConnection {
  provider: IntegrationProvider;
  connected: boolean;
  connectedAt?: string;
  accountLabel?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
  metadata?: Record<string, string>;
}

export interface ProviderSetupStatus {
  provider: IntegrationProvider;
  ready: boolean;
  missing: string[];
  mode: 'oauth' | 'token';
  hint: string;
}

type IntegrationState = Record<IntegrationProvider, IntegrationConnection>;
type VolatileTokenState = Record<
  IntegrationProvider,
  {
    accessToken?: string;
    refreshToken?: string;
    metadata?: Record<string, string>;
  }
>;

const SENSITIVE_METADATA_KEYS = ['pageAccessToken'] as const;
const INTEGRATION_FETCH_TIMEOUT_MS = 5000;
const EMPTY_PUBLIC_APP_CONFIG: PublicAppConfig = {
  oauth: {},
  traffic: {
    provider: 'fallback' as const,
    liveTrafficEnabled: false,
  },
};

interface GmailListResponse {
  messages?: Array<{ id?: string }>;
}

interface GmailMessageResponse {
  id?: string;
  snippet?: string;
  payload?: {
    headers?: Array<{ name?: string; value?: string }>;
  };
}

interface OutlookMessagesResponse {
  value?: Array<{
    id?: string;
    subject?: string;
    bodyPreview?: string;
    receivedDateTime?: string;
    from?: {
      emailAddress?: {
        name?: string;
        address?: string;
      };
    };
  }>;
}

interface SlackConversationsResponse {
  ok?: boolean;
  channels?: Array<{
    id?: string;
    name?: string;
    is_im?: boolean;
    unread_count_display?: number;
  }>;
}

interface SlackHistoryResponse {
  ok?: boolean;
  messages?: Array<{
    text?: string;
    ts?: string;
  }>;
}

interface MessengerAccountsResponse {
  data?: Array<{
    id?: string;
    name?: string;
    access_token?: string;
  }>;
}

interface MessengerConversationsResponse {
  data?: Array<{
    id?: string;
    updated_time?: string;
    unread_count?: number;
    snippet?: string;
    participants?: {
      data?: Array<{ name?: string }>;
    };
  }>;
}

function createDefaultState(): IntegrationState {
  return {
    gmail: { provider: 'gmail', connected: false },
    outlook: { provider: 'outlook', connected: false },
    slack: { provider: 'slack', connected: false },
    messenger: { provider: 'messenger', connected: false },
    linkedin: { provider: 'linkedin', connected: false },
  };
}

function createDefaultVolatileTokens(): VolatileTokenState {
  return {
    gmail: {},
    outlook: {},
    slack: {},
    messenger: {},
    linkedin: {},
  };
}

const volatileTokens: VolatileTokenState = createDefaultVolatileTokens();
const refreshPromises: Partial<Record<IntegrationProvider, Promise<IntegrationConnection>>> = {};
let volatileTokensHydrated = false;

function nonEmpty(value?: string): boolean {
  return Boolean(value && value.trim().length > 0);
}

function sanitizeMetadataForPersistence(
  metadata?: Record<string, string>
): Record<string, string> | undefined {
  if (!metadata || typeof metadata !== 'object') {
    return undefined;
  }

  const sanitized = Object.fromEntries(
    Object.entries(metadata).filter(
      ([key, value]) =>
        !SENSITIVE_METADATA_KEYS.includes(key as (typeof SENSITIVE_METADATA_KEYS)[number]) &&
        nonEmpty(value)
    )
  );

  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
}

function extractSensitiveMetadata(
  metadata?: Record<string, string>
): Record<string, string> | undefined {
  if (!metadata || typeof metadata !== 'object') {
    return undefined;
  }
  const sensitive = Object.fromEntries(
    Object.entries(metadata).filter(
      ([key, value]) =>
        SENSITIVE_METADATA_KEYS.includes(key as (typeof SENSITIVE_METADATA_KEYS)[number]) &&
        nonEmpty(value)
    )
  );
  return Object.keys(sensitive).length > 0 ? sensitive : undefined;
}

function mergeMetadata(
  persisted?: Record<string, string>,
  sensitive?: Record<string, string>
): Record<string, string> | undefined {
  const merged = {
    ...(persisted ?? {}),
    ...(sensitive ?? {}),
  };
  return Object.keys(merged).length > 0 ? merged : undefined;
}

function isTokenExpired(expiresAt?: string): boolean {
  if (!expiresAt) {
    return false;
  }
  return Date.now() >= new Date(expiresAt).getTime();
}

function supportsRefreshToken(provider: IntegrationProvider): boolean {
  return provider === 'gmail' || provider === 'outlook';
}

function hasUsableAuthorization(
  provider: IntegrationProvider,
  accessToken?: string,
  expiresAt?: string,
  refreshToken?: string
): boolean {
  if (nonEmpty(accessToken) && !isTokenExpired(expiresAt)) {
    return true;
  }
  return supportsRefreshToken(provider) && nonEmpty(refreshToken);
}

function normalizeVolatileState(raw: unknown): VolatileTokenState {
  const defaults = createDefaultVolatileTokens();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const parsed = raw as Partial<VolatileTokenState>;
  (Object.keys(defaults) as IntegrationProvider[]).forEach((provider) => {
    const candidate = parsed[provider];
    if (!candidate || typeof candidate !== 'object') {
      return;
    }
    defaults[provider] = {
      accessToken: nonEmpty(candidate.accessToken) ? candidate.accessToken : undefined,
      refreshToken: nonEmpty(candidate.refreshToken) ? candidate.refreshToken : undefined,
      metadata: mergeMetadata(undefined, candidate.metadata),
    };
  });

  return defaults;
}

async function hydrateVolatileTokens(): Promise<void> {
  if (volatileTokensHydrated) {
    return;
  }

  const raw = await secureStoreGetItem(INTEGRATION_TOKENS_KEY);
  if (raw) {
    try {
      const parsed = normalizeVolatileState(JSON.parse(raw));
      (Object.keys(parsed) as IntegrationProvider[]).forEach((provider) => {
        volatileTokens[provider] = parsed[provider];
      });
    } catch {
      // Ignore corrupt secure payloads and continue with empty state.
    }
  }

  volatileTokensHydrated = true;
}

async function persistVolatileTokens(): Promise<void> {
  await hydrateVolatileTokens();
  const hasAnySensitiveValue = (Object.keys(volatileTokens) as IntegrationProvider[]).some((provider) => {
    const current = volatileTokens[provider];
    return Boolean(
      nonEmpty(current.accessToken) ||
        nonEmpty(current.refreshToken) ||
        (current.metadata && Object.keys(current.metadata).length > 0)
    );
  });

  if (!hasAnySensitiveValue) {
    await secureStoreRemoveItem(INTEGRATION_TOKENS_KEY);
    return;
  }

  await secureStoreSetItem(INTEGRATION_TOKENS_KEY, JSON.stringify(volatileTokens));
}

function normalizeState(raw: unknown): IntegrationState {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const parsed = raw as Partial<Record<IntegrationProvider, Partial<IntegrationConnection>>>;
  const merged = { ...defaults };
  (Object.keys(defaults) as IntegrationProvider[]).forEach((provider) => {
    const next = parsed[provider];
    if (next && typeof next === 'object') {
      merged[provider] = {
        ...defaults[provider],
        ...next,
        provider,
        connected: hasUsableAuthorization(
          provider,
          next.accessToken,
          next.expiresAt,
          next.refreshToken
        ),
      };
    }
  });

  return merged;
}

function applyVolatileTokens(state: IntegrationState): IntegrationState {
  const merged = createDefaultState();
  (Object.keys(merged) as IntegrationProvider[]).forEach((provider) => {
    const current = state[provider];
    const volatile = volatileTokens[provider];
    const accessToken = volatile.accessToken ?? current.accessToken;
    const refreshToken = volatile.refreshToken ?? current.refreshToken;
    const metadata = mergeMetadata(current.metadata, volatile.metadata);
    merged[provider] = {
      ...current,
      accessToken,
      refreshToken,
      metadata,
      connected: hasUsableAuthorization(provider, accessToken, current.expiresAt, refreshToken),
    };
  });
  return merged;
}

async function readState(): Promise<IntegrationState> {
  await hydrateVolatileTokens();
  const raw = await storageGetItem(INTEGRATIONS_KEY);
  if (!raw) {
    return applyVolatileTokens(createDefaultState());
  }

  try {
    return applyVolatileTokens(normalizeState(JSON.parse(raw)));
  } catch {
    return applyVolatileTokens(createDefaultState());
  }
}

async function writeState(state: IntegrationState): Promise<void> {
  const persisted = createDefaultState();
  (Object.keys(persisted) as IntegrationProvider[]).forEach((provider) => {
    const connection = state[provider];
    persisted[provider] = {
      provider,
      connected: false,
      connectedAt: connection.connectedAt,
      accountLabel: connection.accountLabel,
      expiresAt: connection.expiresAt,
      metadata: sanitizeMetadataForPersistence(connection.metadata),
    };
  });
  await storageSetItem(INTEGRATIONS_KEY, JSON.stringify(persisted));
}

async function upsertConnection(
  provider: IntegrationProvider,
  connection: Partial<IntegrationConnection>
): Promise<IntegrationConnection> {
  const state = await readState();
  const previousVolatile = volatileTokens[provider];

  const nextAccessToken =
    connection.accessToken !== undefined
      ? connection.accessToken
      : previousVolatile.accessToken ?? state[provider].accessToken;
  const nextRefreshToken =
    connection.refreshToken !== undefined
      ? connection.refreshToken
      : previousVolatile.refreshToken ?? state[provider].refreshToken;

  const mergedMetadata = mergeMetadata(
    sanitizeMetadataForPersistence({
      ...(state[provider].metadata ?? {}),
      ...(connection.metadata ?? {}),
    }),
    mergeMetadata(previousVolatile.metadata, extractSensitiveMetadata(connection.metadata))
  );

  volatileTokens[provider] = {
    accessToken: nextAccessToken,
    refreshToken: nextRefreshToken,
    metadata: mergeMetadata(previousVolatile.metadata, extractSensitiveMetadata(connection.metadata)),
  };

  if (!volatileTokens[provider].accessToken) {
    delete volatileTokens[provider].accessToken;
  }
  if (!volatileTokens[provider].refreshToken) {
    delete volatileTokens[provider].refreshToken;
  }
  if (!volatileTokens[provider].metadata || Object.keys(volatileTokens[provider].metadata ?? {}).length === 0) {
    delete volatileTokens[provider].metadata;
  }

  state[provider] = {
    ...state[provider],
    ...connection,
    provider,
    accessToken: nextAccessToken,
    refreshToken: nextRefreshToken,
    metadata: mergedMetadata,
    connected:
      connection.connected === false
        ? false
        : hasUsableAuthorization(
            provider,
            nextAccessToken,
            connection.expiresAt ?? state[provider].expiresAt,
            nextRefreshToken
          ),
    connectedAt: connection.connectedAt ?? state[provider].connectedAt ?? new Date().toISOString(),
  };
  await writeState(state);
  await persistVolatileTokens();
  return (await readState())[provider];
}

export async function getIntegrationConnections(): Promise<IntegrationState> {
  return readState();
}

export async function getIntegrationConnection(
  provider: IntegrationProvider
): Promise<IntegrationConnection> {
  const state = await readState();
  return state[provider];
}

export async function disconnectIntegration(provider: IntegrationProvider): Promise<void> {
  const state = await readState();
  volatileTokens[provider] = {};
  delete refreshPromises[provider];
  state[provider] = {
    provider,
    connected: false,
  };
  await writeState(state);
  await persistVolatileTokens();
}

function getEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value || undefined;
}

async function getResolvedProviderCredentials(
  provider: IntegrationProvider,
): Promise<ProviderCredentials> {
  const [credentials, publicConfig] = await Promise.all([
    getProviderCredentials(provider),
    getPublicAppConfig().catch(() => EMPTY_PUBLIC_APP_CONFIG),
  ]);

  if (provider === 'gmail') {
    return {
      ...credentials,
      googleClientId:
        credentials.googleClientId ??
        getEnv('EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID') ??
        publicConfig.oauth.googleClientId,
    };
  }

  if (provider === 'outlook') {
    return {
      ...credentials,
      microsoftClientId:
        credentials.microsoftClientId ??
        getEnv('EXPO_PUBLIC_MICROSOFT_OAUTH_CLIENT_ID') ??
        publicConfig.oauth.microsoftClientId,
      microsoftTenantId:
        credentials.microsoftTenantId ??
        getEnv('EXPO_PUBLIC_MICROSOFT_TENANT_ID') ??
        publicConfig.oauth.microsoftTenantId,
    };
  }

  if (provider === 'linkedin') {
    return {
      ...credentials,
      linkedinClientId:
        credentials.linkedinClientId ??
        getEnv('EXPO_PUBLIC_LINKEDIN_CLIENT_ID') ??
        publicConfig.oauth.linkedinClientId,
    };
  }

  if (provider === 'slack') {
    return {
      ...credentials,
      slackClientId:
        credentials.slackClientId ??
        getEnv('EXPO_PUBLIC_SLACK_CLIENT_ID') ??
        publicConfig.oauth.slackClientId,
      slackScopes:
        credentials.slackScopes ??
        getEnv('EXPO_PUBLIC_SLACK_SCOPES') ??
        publicConfig.oauth.slackScopes,
    };
  }

  return {
    ...credentials,
    facebookAppId:
      credentials.facebookAppId ??
      getEnv('EXPO_PUBLIC_FACEBOOK_APP_ID') ??
      publicConfig.oauth.facebookAppId,
    facebookScopes:
      credentials.facebookScopes ??
      getEnv('EXPO_PUBLIC_FACEBOOK_SCOPES') ??
      publicConfig.oauth.facebookScopes,
  };
}

export async function getProviderSetupStatus(
  provider: IntegrationProvider
): Promise<ProviderSetupStatus> {
  const credentials = await getResolvedProviderCredentials(provider);

  if (provider === 'gmail') {
    const clientId = credentials.googleClientId;
    const missing = nonEmpty(clientId) ? [] : ['Google OAuth Client ID'];
    return {
      provider,
      ready: missing.length === 0,
      missing,
      mode: 'oauth',
      hint: 'Requires Google OAuth client ID.',
    };
  }

  if (provider === 'outlook') {
    const clientId = credentials.microsoftClientId;
    const missing = nonEmpty(clientId) ? [] : ['Microsoft OAuth Client ID'];
    return {
      provider,
      ready: missing.length === 0,
      missing,
      mode: 'oauth',
      hint: 'Requires Microsoft OAuth client ID (tenant optional).',
    };
  }

  if (provider === 'linkedin') {
    const clientId = credentials.linkedinClientId;
    const missing = nonEmpty(clientId) ? [] : ['LinkedIn Client ID'];
    return {
      provider,
      ready: missing.length === 0,
      missing,
      mode: 'oauth',
      hint: 'Requires LinkedIn OAuth client ID.',
    };
  }

  if (provider === 'slack') {
    const token = credentials.slackUserToken ?? getEnv('EXPO_PUBLIC_SLACK_USER_TOKEN');
    if (nonEmpty(token)) {
      return {
        provider,
        ready: true,
        missing: [],
        mode: 'token',
        hint: 'Using direct Slack token mode.',
      };
    }
    const clientId = credentials.slackClientId;
    const clientSecret = credentials.slackClientSecret ?? getEnv('EXPO_PUBLIC_SLACK_CLIENT_SECRET');
    const missing = [
      !nonEmpty(clientId) ? 'Slack Client ID' : null,
      !nonEmpty(clientSecret) ? 'Slack Client Secret' : null,
    ].filter((item): item is string => Boolean(item));
    return {
      provider,
      ready: missing.length === 0,
      missing,
      mode: 'oauth',
      hint: 'Use Slack OAuth (client id + secret) or direct user token.',
    };
  }

  const pageToken = credentials.messengerPageToken ?? getEnv('EXPO_PUBLIC_MESSENGER_PAGE_TOKEN');
  const pageId = credentials.messengerPageId ?? getEnv('EXPO_PUBLIC_MESSENGER_PAGE_ID');
  if (nonEmpty(pageToken) && nonEmpty(pageId)) {
    return {
      provider,
      ready: true,
      missing: [],
      mode: 'token',
      hint: 'Using preset page token mode.',
    };
  }

  const appId = credentials.facebookAppId;
  const appSecret = credentials.facebookAppSecret ?? getEnv('EXPO_PUBLIC_FACEBOOK_APP_SECRET');
  const missing = [
    !nonEmpty(appId) ? 'Facebook App ID' : null,
    !nonEmpty(appSecret) ? 'Facebook App Secret' : null,
  ].filter((item): item is string => Boolean(item));

  return {
    provider,
    ready: missing.length === 0,
    missing,
    mode: 'oauth',
    hint: 'Use Facebook OAuth (app id + secret) or preset page token + page ID.',
  };
}

export async function clearIntegrationsForTests(): Promise<void> {
  await storageRemoveItem(INTEGRATIONS_KEY);
  const defaults = createDefaultVolatileTokens();
  (Object.keys(defaults) as IntegrationProvider[]).forEach((provider) => {
    volatileTokens[provider] = {};
    delete refreshPromises[provider];
  });
  volatileTokensHydrated = false;
  await secureStoreRemoveItem(INTEGRATION_TOKENS_KEY);
}

export async function clearIntegrationConnectionsForSecurity(): Promise<void> {
  await clearIntegrationsForTests();
}

export async function setIntegrationConnectionForTests(
  provider: IntegrationProvider,
  connection: Partial<IntegrationConnection>
): Promise<void> {
  await upsertConnection(provider, connection);
}

function getHeader(headers: Array<{ name?: string; value?: string }> | undefined, key: string): string {
  const hit = headers?.find((item) => item.name?.toLowerCase() === key.toLowerCase());
  return hit?.value?.trim() || '';
}

function toRelativeTime(input?: string | number): string {
  if (input === undefined || input === null) return 'now';

  let date: Date | null = null;
  if (typeof input === 'number') {
    const millis = input < 1_000_000_000_000 ? input * 1000 : input;
    date = new Date(millis);
  } else {
    const value = input.trim();
    if (!value) return 'now';

    if (/^\d+(\.\d+)?$/.test(value)) {
      const numeric = Number(value);
      if (!Number.isNaN(numeric)) {
        const millis = numeric < 1_000_000_000_000 ? numeric * 1000 : numeric;
        date = new Date(millis);
      }
    } else {
      date = new Date(value);
    }
  }

  if (!date || Number.isNaN(date.getTime())) return 'now';
  const diffMs = Date.now() - date.getTime();
  if (diffMs <= 0) return 'now';
  const diffMin = Math.max(1, Math.round(diffMs / 60000));
  if (diffMin < 60) return `${diffMin}m`;
  const diffHour = Math.round(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h`;
  const diffDay = Math.round(diffHour / 24);
  return `${diffDay}d`;
}

function createOAuthState(): string {
  try {
    if (globalThis.crypto?.getRandomValues) {
      const bytes = new Uint8Array(16);
      globalThis.crypto.getRandomValues(bytes);
      return Array.from(bytes)
        .map((value) => value.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below.
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

async function authFetchJson<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), INTEGRATION_FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

interface TokenRefreshResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

async function refreshGoogleAccessToken(connection: IntegrationConnection): Promise<IntegrationConnection> {
  const refreshToken = connection.refreshToken;
  const credentials = await getResolvedProviderCredentials('gmail');
  const clientId = credentials.googleClientId;
  if (!clientId || !refreshToken) {
    throw new Error('Google refresh requires a client ID and refresh token.');
  }

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: new URLSearchParams({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }).toString(),
  });
  if (!response.ok) {
    throw new Error('Google token refresh failed.');
  }

  const data = (await response.json()) as TokenRefreshResponse;
  if (!data.access_token) {
    throw new Error('Google token refresh returned no access token.');
  }

  return upsertConnection('gmail', {
    connected: true,
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? refreshToken,
    expiresAt: expiresAtFromNow(data.expires_in),
  });
}

async function refreshMicrosoftAccessToken(connection: IntegrationConnection): Promise<IntegrationConnection> {
  const refreshToken = connection.refreshToken;
  const credentials = await getResolvedProviderCredentials('outlook');
  const clientId = credentials.microsoftClientId;
  const tenantId = credentials.microsoftTenantId ?? 'common';
  if (!clientId || !refreshToken) {
    throw new Error('Microsoft refresh requires a client ID and refresh token.');
  }

  const response = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: new URLSearchParams({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      scope: 'offline_access Mail.Read openid profile email',
    }).toString(),
  });
  if (!response.ok) {
    throw new Error('Microsoft token refresh failed.');
  }

  const data = (await response.json()) as TokenRefreshResponse;
  if (!data.access_token) {
    throw new Error('Microsoft token refresh returned no access token.');
  }

  return upsertConnection('outlook', {
    connected: true,
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? refreshToken,
    expiresAt: expiresAtFromNow(data.expires_in),
  });
}

async function refreshProviderConnection(provider: IntegrationProvider): Promise<IntegrationConnection> {
  const connection = await getIntegrationConnection(provider);
  if (!connection.refreshToken || !supportsRefreshToken(provider)) {
    return connection;
  }

  if (provider === 'gmail') {
    return refreshGoogleAccessToken(connection);
  }

  if (provider === 'outlook') {
    return refreshMicrosoftAccessToken(connection);
  }

  return connection;
}

async function ensureFreshConnection(provider: IntegrationProvider): Promise<IntegrationConnection> {
  const connection = await getIntegrationConnection(provider);
  if (nonEmpty(connection.accessToken) && !isTokenExpired(connection.expiresAt)) {
    return connection;
  }
  if (!supportsRefreshToken(provider) || !nonEmpty(connection.refreshToken)) {
    return connection;
  }

  if (!refreshPromises[provider]) {
    refreshPromises[provider] = refreshProviderConnection(provider).finally(() => {
      delete refreshPromises[provider];
    });
  }

  return refreshPromises[provider]!;
}

async function fetchGmailEmails(connection: IntegrationConnection, maxResults: number): Promise<Email[]> {
  const activeConnection = await ensureFreshConnection('gmail');
  const accessToken = activeConnection.accessToken;
  if (!accessToken) {
    return [];
  }
  const list = await authFetchJson<GmailListResponse>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is:unread&maxResults=${Math.max(1, maxResults)}&labelIds=INBOX`,
    accessToken
  );
  const ids = (list.messages ?? []).map((item) => item.id).filter(Boolean) as string[];
  if (ids.length === 0) {
    return [];
  }

  const details = await Promise.all(
    ids.map((id) =>
      authFetchJson<GmailMessageResponse>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        accessToken
      ).catch(() => null)
    )
  );

  return details
    .filter(Boolean)
    .map((item) => {
      const message = item as GmailMessageResponse;
      const subject = getHeader(message.payload?.headers, 'Subject') || '(No subject)';
      const from = getHeader(message.payload?.headers, 'From') || 'Unknown sender';
      const dateHeader = getHeader(message.payload?.headers, 'Date');
      return {
        id: `gmail-${message.id ?? Math.random().toString(36).slice(2)}`,
        title: subject,
        sender: from,
        preview: message.snippet?.trim() || 'No preview available.',
        time: toRelativeTime(dateHeader),
      } satisfies Email;
    })
    .slice(0, maxResults);
}

async function fetchOutlookEmails(connection: IntegrationConnection, maxResults: number): Promise<Email[]> {
  const activeConnection = await ensureFreshConnection('outlook');
  const accessToken = activeConnection.accessToken;
  if (!accessToken) {
    return [];
  }
  const data = await authFetchJson<OutlookMessagesResponse>(
    `https://graph.microsoft.com/v1.0/me/messages?$top=${Math.max(1, maxResults)}&$filter=isRead eq false&$select=id,subject,bodyPreview,receivedDateTime,from`,
    accessToken
  );

  return (data.value ?? []).map((item, index) => ({
    id: `outlook-${item.id ?? index}`,
    title: item.subject?.trim() || '(No subject)',
    sender:
      item.from?.emailAddress?.name ||
      item.from?.emailAddress?.address ||
      'Unknown sender',
    preview: item.bodyPreview?.trim() || 'No preview available.',
    time: toRelativeTime(item.receivedDateTime),
  }));
}

async function fetchSlackUnreadMessages(
  accessToken: string,
  maxResults: number
): Promise<UnreadMessage[]> {
  const list = await authFetchJson<SlackConversationsResponse>(
    'https://slack.com/api/conversations.list?types=public_channel,private_channel,im,mpim&exclude_archived=true&limit=60',
    accessToken
  );
  if (!list.ok) {
    return [];
  }

  const unreadChannels = (list.channels ?? [])
    .filter((channel) => (channel.unread_count_display ?? 0) > 0 && channel.id)
    .slice(0, maxResults);

  const histories = await Promise.all(
    unreadChannels.map((channel) =>
      authFetchJson<SlackHistoryResponse>(
        `https://slack.com/api/conversations.history?channel=${encodeURIComponent(channel.id ?? '')}&limit=1`,
        accessToken
      ).catch(() => null)
    )
  );

  return unreadChannels.map((channel, index) => {
    const message = histories[index]?.messages?.[0];
    return {
      id: `slack-${channel.id ?? index}`,
      platform: 'Slack',
      sender: channel.is_im ? 'Direct message' : `#${channel.name ?? 'channel'}`,
      preview: message?.text?.trim() || 'New unread message.',
      time: toRelativeTime(message?.ts ? Number(message.ts) : undefined),
      unreadCount: Math.max(1, channel.unread_count_display ?? 1),
    } satisfies UnreadMessage;
  });
}

async function fetchMessengerUnreadMessages(
  connection: IntegrationConnection,
  maxResults: number
): Promise<UnreadMessage[]> {
  const pageId = connection.metadata?.pageId;
  const pageToken = connection.metadata?.pageAccessToken;
  if (!pageId || !pageToken) {
    return [];
  }

  const data = await authFetchJson<MessengerConversationsResponse>(
    `https://graph.facebook.com/v20.0/${encodeURIComponent(pageId)}/conversations?fields=id,updated_time,unread_count,snippet,participants{name}&limit=${Math.max(1, maxResults)}`,
    pageToken
  );

  return (data.data ?? [])
    .filter((item) => (item.unread_count ?? 0) > 0)
    .map((item, index) => {
      const sender =
        item.participants?.data?.find((participant) => participant.name !== connection.accountLabel)
          ?.name ||
        item.participants?.data?.[0]?.name ||
        'Messenger chat';

      return {
        id: `messenger-${item.id ?? index}`,
        platform: 'Messenger',
        sender,
        preview: item.snippet?.trim() || 'Unread message.',
        time: toRelativeTime(item.updated_time),
        unreadCount: Math.max(1, item.unread_count ?? 1),
      } satisfies UnreadMessage;
    })
    .slice(0, maxResults);
}

export async function fetchConnectedEmails(maxResults = 6): Promise<Email[]> {
  const state = await readState();
  const jobs: Array<Promise<Email[]>> = [];

  if (state.gmail.connected) {
    jobs.push(fetchGmailEmails(state.gmail, maxResults).catch(() => []));
  }
  if (state.outlook.connected) {
    jobs.push(fetchOutlookEmails(state.outlook, maxResults).catch(() => []));
  }

  const flattened = (await Promise.all(jobs)).flat();
  if (flattened.length > 0) {
    return flattened.slice(0, maxResults);
  }
  return [];
}

export async function fetchUnreadMessages(maxResults = 6): Promise<UnreadMessage[]> {
  const state = await readState();
  const jobs: Array<Promise<UnreadMessage[]>> = [];

  if (state.slack.connected && state.slack.accessToken) {
    jobs.push(fetchSlackUnreadMessages(state.slack.accessToken, maxResults).catch(() => []));
  }
  if (state.messenger.connected && state.messenger.accessToken) {
    jobs.push(fetchMessengerUnreadMessages(state.messenger, maxResults).catch(() => []));
  }

  const flattened = (await Promise.all(jobs)).flat();
  if (flattened.length > 0) {
    return flattened.slice(0, maxResults);
  }
  return [];
}

function expiresAtFromNow(expiresIn?: number): string | undefined {
  if (!expiresIn || Number.isNaN(expiresIn)) {
    return undefined;
  }
  return new Date(Date.now() + Math.max(0, expiresIn - 30) * 1000).toISOString();
}

async function connectGoogleGmail(): Promise<IntegrationConnection> {
  const credentials = await getResolvedProviderCredentials('gmail');
  const clientId = credentials.googleClientId;
  if (!clientId) {
    throw new Error('Google OAuth Client ID is missing. Open setup and enter it first.');
  }

  const AuthSession = await import('expo-auth-session');
  const { Platform } = await import('react-native');

  // Only initialize WebBrowser on native platforms
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    const WebBrowser = await import('expo-web-browser');
    try {
      WebBrowser.maybeCompleteAuthSession();
    } catch (e) {
      // Ignore initialization errors on dev
    }
  }
  const clientIdBase = clientId.replace('.apps.googleusercontent.com', '');
  const reverseClientId = `com.googleusercontent.apps.${clientIdBase}`;
  const redirectUri =
    Platform.OS === 'ios'
      ? `${reverseClientId}:/oauthredirect`
      : AuthSession.makeRedirectUri({ scheme: 'briefly', path: 'oauth' });
  const discovery = {
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
  };

  const request = new AuthSession.AuthRequest({
    clientId,
    scopes: ['openid', 'profile', 'email', 'https://www.googleapis.com/auth/gmail.readonly'],
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
    extraParams: {
      access_type: 'offline',
      prompt: 'consent select_account',
      include_granted_scopes: 'true',
    },
  });

  const result = await request.promptAsync(discovery, { preferEphemeralSession: false });
  if (result.type !== 'success' || !result.params?.code) {
    throw new Error('Google OAuth was cancelled.');
  }

  const token = await AuthSession.exchangeCodeAsync(
    {
      clientId,
      code: result.params.code,
      redirectUri,
      extraParams: request.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
    },
    discovery
  );

  const accessToken = (token as { accessToken?: string }).accessToken;
  const refreshToken = (token as { refreshToken?: string }).refreshToken;
  const expiresIn = (token as { expiresIn?: number }).expiresIn;
  if (!accessToken) {
    throw new Error('Google OAuth did not return an access token.');
  }

  const profile: { emailAddress?: string } = await authFetchJson<{ emailAddress?: string }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/profile',
    accessToken
  ).catch(() => ({ emailAddress: undefined }));

  return upsertConnection('gmail', {
    connected: true,
    accountLabel: profile.emailAddress ?? 'Gmail',
    accessToken,
    refreshToken,
    expiresAt: expiresAtFromNow(expiresIn),
  });
}

async function connectMicrosoftOutlook(): Promise<IntegrationConnection> {
  const credentials = await getResolvedProviderCredentials('outlook');
  const clientId = credentials.microsoftClientId;
  if (!clientId) {
    throw new Error('Microsoft OAuth Client ID is missing. Open setup and enter it first.');
  }

  const AuthSession = await import('expo-auth-session');
  const { Platform } = await import('react-native');

  // Only initialize WebBrowser on native platforms
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    const WebBrowser = await import('expo-web-browser');
    try {
      WebBrowser.maybeCompleteAuthSession();
    } catch (e) {
      // Ignore initialization errors on dev
    }
  }

  const tenantId =
    credentials.microsoftTenantId ?? 'common';
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'briefly', path: 'oauth' });
  const discovery = {
    authorizationEndpoint: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize`,
    tokenEndpoint: `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
  };

  const request = new AuthSession.AuthRequest({
    clientId,
    scopes: ['openid', 'profile', 'email', 'offline_access', 'Mail.Read'],
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: true,
    prompt: AuthSession.Prompt.SelectAccount,
    extraParams: {
      prompt: 'select_account',
    },
  });

  const result = await request.promptAsync(discovery, { preferEphemeralSession: false });
  if (result.type !== 'success' || !result.params?.code) {
    throw new Error('Microsoft OAuth was cancelled.');
  }

  const token = await AuthSession.exchangeCodeAsync(
    {
      clientId,
      code: result.params.code,
      redirectUri,
      extraParams: request.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
    },
    discovery
  );

  const accessToken = (token as { accessToken?: string }).accessToken;
  const refreshToken = (token as { refreshToken?: string }).refreshToken;
  const expiresIn = (token as { expiresIn?: number }).expiresIn;
  if (!accessToken) {
    throw new Error('Microsoft OAuth did not return an access token.');
  }

  const me: { displayName?: string; userPrincipalName?: string } = await authFetchJson<{
    displayName?: string;
    userPrincipalName?: string;
  }>(
    'https://graph.microsoft.com/v1.0/me?$select=displayName,userPrincipalName',
    accessToken
  ).catch(() => ({ displayName: undefined, userPrincipalName: undefined }));

  return upsertConnection('outlook', {
    connected: true,
    accountLabel: me.userPrincipalName ?? me.displayName ?? 'Outlook',
    accessToken,
    refreshToken,
    expiresAt: expiresAtFromNow(expiresIn),
  });
}

async function connectSlack(): Promise<IntegrationConnection> {
  const credentials = await getResolvedProviderCredentials('slack');
  const clientId = credentials.slackClientId;
  const clientSecret = credentials.slackClientSecret ?? getEnv('EXPO_PUBLIC_SLACK_CLIENT_SECRET');
  const presetToken = credentials.slackUserToken ?? getEnv('EXPO_PUBLIC_SLACK_USER_TOKEN');

  if (presetToken) {
    return upsertConnection('slack', {
      connected: true,
      accountLabel: 'Slack',
      accessToken: presetToken,
    });
  }

  if (!clientId || !clientSecret) {
    throw new Error(
      'Slack requires EXPO_PUBLIC_SLACK_CLIENT_ID and EXPO_PUBLIC_SLACK_CLIENT_SECRET, or EXPO_PUBLIC_SLACK_USER_TOKEN.'
    );
  }

  const AuthSession = await import('expo-auth-session');
  const WebBrowser = await import('expo-web-browser');
  const { Platform } = await import('react-native');

  // Only initialize WebBrowser on native platforms
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      WebBrowser.maybeCompleteAuthSession();
    } catch (e) {
      // Ignore initialization errors on dev
    }
  }
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'briefly' });
  const scopes =
    credentials.slackScopes ||
    'channels:read,groups:read,im:read,mpim:read,channels:history,groups:history,im:history,mpim:history';
  const oauthState = createOAuthState();

  const authUrl =
    `https://slack.com/oauth/v2/authorize?client_id=${encodeURIComponent(clientId)}` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&user_scope=${encodeURIComponent(scopes)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&state=${encodeURIComponent(oauthState)}`;

  const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
  if (result.type !== 'success' || !result.url) {
    throw new Error('Slack OAuth was cancelled.');
  }

  const callbackUrl = new URL(result.url);
  const returnedState = callbackUrl.searchParams.get('state');
  if (!returnedState || returnedState !== oauthState) {
    throw new Error('Slack OAuth state validation failed.');
  }
  const code = callbackUrl.searchParams.get('code');
  if (!code) {
    throw new Error('Slack OAuth did not return an authorization code.');
  }

  const response = await fetch('https://slack.com/api/oauth.v2.access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }).toString(),
  });
  if (!response.ok) {
    throw new Error('Slack token exchange failed.');
  }

  const data = (await response.json()) as {
    ok?: boolean;
    access_token?: string;
    team?: { name?: string };
    authed_user?: { access_token?: string };
  };
  if (!data.ok) {
    throw new Error('Slack token exchange failed.');
  }

  const accessToken = data.authed_user?.access_token || data.access_token;
  if (!accessToken) {
    throw new Error('Slack OAuth did not return a usable access token.');
  }

  return upsertConnection('slack', {
    connected: true,
    accountLabel: data.team?.name ?? 'Slack',
    accessToken,
  });
}

async function connectMessenger(): Promise<IntegrationConnection> {
  const credentials = await getResolvedProviderCredentials('messenger');
  const clientId = credentials.facebookAppId;
  const clientSecret = credentials.facebookAppSecret ?? getEnv('EXPO_PUBLIC_FACEBOOK_APP_SECRET');
  const presetToken = credentials.messengerPageToken ?? getEnv('EXPO_PUBLIC_MESSENGER_PAGE_TOKEN');
  const presetPageId = credentials.messengerPageId ?? getEnv('EXPO_PUBLIC_MESSENGER_PAGE_ID');
  const presetPageName = credentials.messengerPageName ?? getEnv('EXPO_PUBLIC_MESSENGER_PAGE_NAME');

  if (presetToken && presetPageId) {
    return upsertConnection('messenger', {
      connected: true,
      accountLabel: presetPageName ?? 'Messenger',
      accessToken: presetToken,
      metadata: {
        pageId: presetPageId,
        pageAccessToken: presetToken,
      },
    });
  }

  if (!clientId || !clientSecret) {
    throw new Error(
      'Messenger requires EXPO_PUBLIC_FACEBOOK_APP_ID and EXPO_PUBLIC_FACEBOOK_APP_SECRET, or a preset page token + page ID.'
    );
  }

  const AuthSession = await import('expo-auth-session');
  const WebBrowser = await import('expo-web-browser');
  const { Platform } = await import('react-native');

  // Only initialize WebBrowser on native platforms
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      WebBrowser.maybeCompleteAuthSession();
    } catch (e) {
      // Ignore initialization errors on dev
    }
  }
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'briefly' });
  const scopes =
    credentials.facebookScopes ||
    'pages_show_list,pages_read_engagement,pages_messaging';
  const oauthState = createOAuthState();

  const authUrl =
    `https://www.facebook.com/v20.0/dialog/oauth?client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&state=${encodeURIComponent(oauthState)}`;

  const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
  if (result.type !== 'success' || !result.url) {
    throw new Error('Facebook OAuth was cancelled.');
  }

  const callback = new URL(result.url);
  const returnedState = callback.searchParams.get('state');
  if (!returnedState || returnedState !== oauthState) {
    throw new Error('Facebook OAuth state validation failed.');
  }
  const code = callback.searchParams.get('code');
  if (!code) {
    throw new Error('Facebook OAuth did not return an authorization code.');
  }

  const tokenResponse = await fetch('https://graph.facebook.com/v20.0/oauth/access_token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      code,
    }).toString(),
  });
  if (!tokenResponse.ok) {
    throw new Error('Facebook token exchange failed.');
  }
  const tokenData = (await tokenResponse.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error('Facebook token exchange failed.');
  }

  const pages = await authFetchJson<MessengerAccountsResponse>(
    'https://graph.facebook.com/v20.0/me/accounts?fields=id,name,access_token',
    tokenData.access_token
  );
  const firstPage = pages.data?.[0];
  if (!firstPage?.id || !firstPage.access_token) {
    throw new Error('No Facebook Page found for Messenger access.');
  }

  return upsertConnection('messenger', {
    connected: true,
    accountLabel: firstPage.name ?? 'Messenger',
    accessToken: tokenData.access_token,
    metadata: {
      pageId: firstPage.id,
      pageAccessToken: firstPage.access_token,
    },
  });
}

async function connectLinkedIn(): Promise<IntegrationConnection> {
  const credentials = await getResolvedProviderCredentials('linkedin');
  const clientId = credentials.linkedinClientId;
  if (!clientId) {
    throw new Error('LinkedIn Client ID is missing. Open setup and enter it first.');
  }

  // Guard: expo-web-browser native module must be available for OAuth flows.
  // It can be missing in Expo Go or if the iOS build is stale.
  let AuthSession: typeof import('expo-auth-session');
  try {
    AuthSession = await import('expo-auth-session');
  } catch (e) {
    throw new Error(
      'OAuth is not available in this build. Please rebuild the native app (npx expo prebuild --clean).'
    );
  }

  const { Platform } = await import('react-native');

  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      const WebBrowser = await import('expo-web-browser');
      WebBrowser.maybeCompleteAuthSession();
    } catch {
      // expo-web-browser native module unavailable — OAuth will likely fail
      throw new Error(
        'expo-web-browser native module is not available. Rebuild your app with: npx expo prebuild --clean, then rebuild via Xcode.'
      );
    }
  }

  // LinkedIn requires HTTPS redirect URIs — use the backend callback endpoint.
  // Local dev: ngrok tunnel → local backend; staging/prod: Render backend.
  // Backend receives the code from LinkedIn and redirects to briefly://oauth?code=...
  const redirectUri = getEnv('EXPO_PUBLIC_LINKEDIN_REDIRECT_URI')
    || `${getEnv('EXPO_PUBLIC_API_BASE_URL') || 'https://briefly-backend-55s5.onrender.com/api'}/auth/linkedin/callback`;
  console.log('[LinkedIn OAuth] redirectUri =', redirectUri);
  const discovery = {
    authorizationEndpoint: 'https://www.linkedin.com/oauth/v2/authorization',
    tokenEndpoint: 'https://www.linkedin.com/oauth/v2/accessToken',
  };

  const state = createOAuthState();
  const request = new AuthSession.AuthRequest({
    clientId,
    scopes: ['openid', 'profile', 'email'],
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    usePKCE: false,
    extraParams: {
      state,
    },
  });

  const result = await request.promptAsync(discovery, { preferEphemeralSession: false });
  if (result.type !== 'success' || !result.params?.code) {
    throw new Error('LinkedIn OAuth was cancelled.');
  }

  // LinkedIn requires server-side token exchange (client_secret needed).
  // We use the backend endpoint if available, otherwise try direct exchange.
  const backendBase = getEnv('EXPO_PUBLIC_API_BASE_URL');
  let accessToken: string | undefined;
  let expiresIn: number | undefined;

  if (backendBase) {
    // Delegate token exchange to the backend (which has the client secret)
    const tokenResponse = await fetch(`${backendBase}/auth/linkedin/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        code: result.params.code,
        redirectUri,
      }),
    });
    if (!tokenResponse.ok) {
      throw new Error('LinkedIn token exchange failed on backend.');
    }
    const tokenData = (await tokenResponse.json()) as { access_token?: string; expires_in?: number };
    accessToken = tokenData.access_token;
    expiresIn = tokenData.expires_in;
  } else {
    throw new Error('LinkedIn OAuth requires a backend for token exchange (client secret cannot be stored in the app).');
  }

  if (!accessToken) {
    throw new Error('LinkedIn OAuth did not return an access token.');
  }

  // Fetch LinkedIn profile using OpenID Connect userinfo endpoint
  const profile: { name?: string; email?: string } = await authFetchJson<{
    name?: string;
    email?: string;
  }>('https://api.linkedin.com/v2/userinfo', accessToken).catch(() => ({
    name: undefined,
    email: undefined,
  }));

  return upsertConnection('linkedin', {
    connected: true,
    accountLabel: profile.email ?? profile.name ?? 'LinkedIn',
    accessToken,
    expiresAt: expiresAtFromNow(expiresIn),
  });
}

export async function connectIntegration(provider: IntegrationProvider): Promise<IntegrationConnection> {
  switch (provider) {
    case 'gmail':
      return connectGoogleGmail();
    case 'outlook':
      return connectMicrosoftOutlook();
    case 'slack':
      return connectSlack();
    case 'messenger':
      return connectMessenger();
    case 'linkedin':
      return connectLinkedIn();
    default:
      throw new Error('Unsupported integration provider.');
  }
}
