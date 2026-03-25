import { Platform } from 'react-native';
import { getCurrentAuthToken } from './authService';
// expo-notifications is redirected to shims/expo-notifications.js by metro.config.js
// so importing it directly is safe — no NativeEventEmitter crash.
import * as Notifications from 'expo-notifications';
import { fetchJson, postJson } from './http';
import { getSelectedPortfolioSymbols } from './preferencesService';
import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const EXPO_PROJECT_ID = '2be43030-f0fd-4b43-a8ca-d741c711f3f4';
const PRICE_ALERT_STATE_KEY = 'briefly.notifications.price.v2';
const DEFAULT_THRESHOLD_PERCENT = 3;

interface LocalPriceAlertState {
  enabled: boolean;
  thresholdPercent: number;
  expoPushToken: string | null;
  syncedAt?: string | null;
}

interface RemotePriceAlertSettings {
  enabled: boolean;
  thresholdPercent: number;
  trackedAssets: string[];
  devicesRegistered: number;
}

export interface PriceAlertState {
  enabled: boolean;
  thresholdPercent: number;
  trackedAssets: string[];
  devicesRegistered: number;
  expoPushToken: string | null;
  synced: boolean;
}

export interface EnablePriceAlertsResult {
  enabled: boolean;
  synced: boolean;
  devicesRegistered: number;
  message?: string;
}

// Set up notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function normalizeThresholdPercent(raw: number | null | undefined): number {
  if (typeof raw !== 'number' || Number.isNaN(raw)) {
    return DEFAULT_THRESHOLD_PERCENT;
  }
  return Math.min(25, Math.max(0.5, Number(raw.toFixed(2))));
}

function normalizeTrackedSymbols(raw: string[] | null | undefined): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return Array.from(
    new Set(
      raw
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().toUpperCase())
        .filter((item) => item.length > 0)
        .slice(0, 20),
    ),
  );
}

async function readLocalState(): Promise<LocalPriceAlertState> {
  const raw = await storageGetItem(PRICE_ALERT_STATE_KEY);
  if (!raw) {
    return {
      enabled: false,
      thresholdPercent: DEFAULT_THRESHOLD_PERCENT,
      expoPushToken: null,
      syncedAt: null,
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<LocalPriceAlertState>;
    return {
      enabled: Boolean(parsed.enabled),
      thresholdPercent: normalizeThresholdPercent(parsed.thresholdPercent),
      expoPushToken:
        typeof parsed.expoPushToken === 'string' && parsed.expoPushToken.length > 0
          ? parsed.expoPushToken
          : null,
      syncedAt:
        typeof parsed.syncedAt === 'string' && parsed.syncedAt.length > 0
          ? parsed.syncedAt
          : null,
    };
  } catch {
    return {
      enabled: false,
      thresholdPercent: DEFAULT_THRESHOLD_PERCENT,
      expoPushToken: null,
      syncedAt: null,
    };
  }
}

async function writeLocalState(state: LocalPriceAlertState): Promise<void> {
  await storageSetItem(
    PRICE_ALERT_STATE_KEY,
    JSON.stringify({
      enabled: state.enabled,
      thresholdPercent: normalizeThresholdPercent(state.thresholdPercent),
      expoPushToken: state.expoPushToken,
      syncedAt: state.syncedAt ?? null,
    }),
  );
}

async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  const { status: currentStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = currentStatus;

  if (currentStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync('price-alerts', {
    name: 'Price Alerts',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
  });
}

async function getExpoPushTokenValue(): Promise<string> {
  const result = await Notifications.getExpoPushTokenAsync({
    projectId: EXPO_PROJECT_ID,
  });
  return result.data;
}

async function getAuthHeaders(): Promise<Record<string, string> | null> {
  const token = await getCurrentAuthToken();
  if (!API_BASE_URL || !token) {
    return null;
  }

  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

async function registerDeviceTokenWithBackend(
  expoPushToken: string,
): Promise<{ devices: number } | null> {
  const headers = await getAuthHeaders();
  if (!headers || !API_BASE_URL) {
    return null;
  }

  return postJson<{ registered: true; devices: number }>(
    `${API_BASE_URL}/alerts/price/device`,
    {
      expoPushToken,
      platform: Platform.OS,
    },
    { headers },
  );
}

async function removeDeviceTokenFromBackend(expoPushToken: string): Promise<void> {
  const headers = await getAuthHeaders();
  if (!headers || !API_BASE_URL) {
    return;
  }

  await fetchJson<{ removed: true; devices: number }>(`${API_BASE_URL}/alerts/price/device`, {
    method: 'DELETE',
    headers,
    body: JSON.stringify({ expoPushToken }),
  });
}

async function pushSettingsToBackend(
  enabled: boolean,
  thresholdPercent: number,
  trackedAssets: string[],
): Promise<RemotePriceAlertSettings | null> {
  const headers = await getAuthHeaders();
  if (!headers || !API_BASE_URL) {
    return null;
  }

  return fetchJson<RemotePriceAlertSettings>(`${API_BASE_URL}/alerts/price`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      enabled,
      thresholdPercent: normalizeThresholdPercent(thresholdPercent),
      trackedAssets: normalizeTrackedSymbols(trackedAssets),
    }),
  });
}

export async function getPriceAlertSettings(): Promise<PriceAlertState> {
  const localState = await readLocalState();
  const trackedAssets = normalizeTrackedSymbols(await getSelectedPortfolioSymbols().catch(() => []));
  const fallback: PriceAlertState = {
    enabled: localState.enabled,
    thresholdPercent: localState.thresholdPercent,
    trackedAssets,
    devicesRegistered: localState.expoPushToken ? 1 : 0,
    expoPushToken: localState.expoPushToken,
    synced: false,
  };

  const headers = await getAuthHeaders();
  if (!headers || !API_BASE_URL) {
    return fallback;
  }

  try {
    const remote = await fetchJson<RemotePriceAlertSettings>(`${API_BASE_URL}/alerts/price`, {
      method: 'GET',
      headers,
    });
    await writeLocalState({
      enabled: remote.enabled,
      thresholdPercent: normalizeThresholdPercent(remote.thresholdPercent),
      expoPushToken: localState.expoPushToken,
      syncedAt: new Date().toISOString(),
    });

    return {
      enabled: remote.enabled,
      thresholdPercent: normalizeThresholdPercent(remote.thresholdPercent),
      trackedAssets:
        remote.trackedAssets.length > 0 ? remote.trackedAssets : trackedAssets,
      devicesRegistered: remote.devicesRegistered,
      expoPushToken: localState.expoPushToken,
      synced: true,
    };
  } catch {
    return fallback;
  }
}

export async function setLocalPriceAlertThreshold(
  thresholdPercent: number,
): Promise<PriceAlertState> {
  const localState = await readLocalState();
  const nextState: LocalPriceAlertState = {
    ...localState,
    thresholdPercent: normalizeThresholdPercent(thresholdPercent),
  };
  await writeLocalState(nextState);
  return {
    enabled: nextState.enabled,
    thresholdPercent: nextState.thresholdPercent,
    trackedAssets: normalizeTrackedSymbols(await getSelectedPortfolioSymbols().catch(() => [])),
    devicesRegistered: nextState.expoPushToken ? 1 : 0,
    expoPushToken: nextState.expoPushToken,
    synced: false,
  };
}

export async function syncPriceAlertsWithBackend(options?: {
  trackedSymbols?: string[];
  thresholdPercent?: number;
  enabled?: boolean;
  expoPushToken?: string | null;
}): Promise<boolean> {
  const headers = await getAuthHeaders();
  if (!headers || !API_BASE_URL) {
    return false;
  }

  const localState = await readLocalState();
  const enabled = options?.enabled ?? localState.enabled;
  const thresholdPercent = normalizeThresholdPercent(
    options?.thresholdPercent ?? localState.thresholdPercent,
  );
  const trackedAssets = normalizeTrackedSymbols(
    options?.trackedSymbols ?? (await getSelectedPortfolioSymbols().catch(() => [])),
  );
  const expoPushToken = options?.expoPushToken ?? localState.expoPushToken;

  try {
    if (expoPushToken) {
      await registerDeviceTokenWithBackend(expoPushToken);
    }
    await pushSettingsToBackend(enabled, thresholdPercent, trackedAssets);
    await writeLocalState({
      enabled,
      thresholdPercent,
      expoPushToken: expoPushToken ?? null,
      syncedAt: new Date().toISOString(),
    });
    return true;
  } catch {
    await writeLocalState({
      enabled,
      thresholdPercent,
      expoPushToken: expoPushToken ?? null,
      syncedAt: null,
    });
    return false;
  }
}

export async function enablePriceAlerts(options?: {
  trackedSymbols?: string[];
  thresholdPercent?: number;
}): Promise<EnablePriceAlertsResult> {
  const hasPermission = await ensureNotificationPermissions();
  if (!hasPermission) {
    return {
      enabled: false,
      synced: false,
      devicesRegistered: 0,
      message: 'Push notifications are disabled on this device.',
    };
  }

  await ensureAndroidChannel();

  const trackedAssets = normalizeTrackedSymbols(
    options?.trackedSymbols ?? (await getSelectedPortfolioSymbols().catch(() => [])),
  );
  const thresholdPercent = normalizeThresholdPercent(options?.thresholdPercent);
  const localState = await readLocalState();

  let expoPushToken = localState.expoPushToken;
  if (!expoPushToken) {
    try {
      expoPushToken = await getExpoPushTokenValue();
    } catch {
      return {
        enabled: false,
        synced: false,
        devicesRegistered: 0,
        message: 'Expo push token could not be created on this device/runtime.',
      };
    }
  }

  await writeLocalState({
    enabled: true,
    thresholdPercent,
    expoPushToken,
    syncedAt: null,
  });

  const synced = await syncPriceAlertsWithBackend({
    trackedSymbols: trackedAssets,
    thresholdPercent,
    enabled: true,
    expoPushToken,
  });

  return {
    enabled: true,
    synced,
    devicesRegistered: expoPushToken ? 1 : 0,
    message: synced
      ? undefined
      : 'Alerts are enabled locally and will sync when your account session is available.',
  };
}

export async function disablePriceAlerts(): Promise<void> {
  const localState = await readLocalState();
  const trackedAssets = normalizeTrackedSymbols(
    await getSelectedPortfolioSymbols().catch(() => []),
  );

  if (localState.expoPushToken) {
    await removeDeviceTokenFromBackend(localState.expoPushToken).catch(() => undefined);
  }
  await pushSettingsToBackend(false, localState.thresholdPercent, trackedAssets).catch(
    () => undefined,
  );

  await writeLocalState({
    enabled: false,
    thresholdPercent: localState.thresholdPercent,
    expoPushToken: null,
    syncedAt: null,
  });
}

export async function sendPriceAlertTestNotification(): Promise<boolean> {
  const hasPermission = await ensureNotificationPermissions();
  if (!hasPermission) {
    return false;
  }

  await ensureAndroidChannel();
  const localState = await readLocalState();
  const headers = await getAuthHeaders();

  if (headers && API_BASE_URL && localState.expoPushToken) {
    try {
      await postJson<{ sent: true; devices: number }>(
        `${API_BASE_URL}/alerts/price/test`,
        {},
        { headers },
      );
      return true;
    } catch {
      // Fall through to a local preview notification.
    }
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Briefly test alert',
      body: 'Remote price alerts are configured. This is a local preview notification.',
    },
    trigger: null,
  });
  return true;
}

export async function unregisterPriceAlertsForLogout(): Promise<void> {
  const localState = await readLocalState();
  if (localState.expoPushToken) {
    await removeDeviceTokenFromBackend(localState.expoPushToken).catch(() => undefined);
  }
  await storageRemoveItem(PRICE_ALERT_STATE_KEY);
}
