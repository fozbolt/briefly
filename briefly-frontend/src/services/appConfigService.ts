import { fetchJson } from './http';

export interface PublicAppConfig {
  oauth: {
    googleClientId?: string;
    microsoftClientId?: string;
    microsoftTenantId?: string;
    linkedinClientId?: string;
    slackClientId?: string;
    slackScopes?: string;
    facebookAppId?: string;
    facebookScopes?: string;
  };
  traffic: {
    provider: 'tomtom' | 'fallback';
    liveTrafficEnabled: boolean;
  };
}

const APP_CONFIG_TTL_MS = 5 * 60_000;
const EMPTY_CONFIG: PublicAppConfig = {
  oauth: {},
  traffic: {
    provider: 'fallback',
    liveTrafficEnabled: false,
  },
};

let cachedConfig: { expiresAt: number; value: PublicAppConfig } | null = null;
let inFlightConfigPromise: Promise<PublicAppConfig> | null = null;

function getApiBaseUrl(): string {
  return process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ?? '';
}

function normalizeConfig(raw: unknown): PublicAppConfig {
  const candidate = raw as Partial<PublicAppConfig> | null | undefined;
  return {
    oauth: {
      googleClientId: candidate?.oauth?.googleClientId?.trim() || undefined,
      microsoftClientId: candidate?.oauth?.microsoftClientId?.trim() || undefined,
      microsoftTenantId: candidate?.oauth?.microsoftTenantId?.trim() || undefined,
      linkedinClientId: candidate?.oauth?.linkedinClientId?.trim() || undefined,
      slackClientId: candidate?.oauth?.slackClientId?.trim() || undefined,
      slackScopes: candidate?.oauth?.slackScopes?.trim() || undefined,
      facebookAppId: candidate?.oauth?.facebookAppId?.trim() || undefined,
      facebookScopes: candidate?.oauth?.facebookScopes?.trim() || undefined,
    },
    traffic: {
      provider: candidate?.traffic?.provider === 'tomtom' ? 'tomtom' : 'fallback',
      liveTrafficEnabled: Boolean(candidate?.traffic?.liveTrafficEnabled),
    },
  };
}

export async function getPublicAppConfig(forceRefresh = false): Promise<PublicAppConfig> {
  const now = Date.now();
  if (!forceRefresh && cachedConfig && cachedConfig.expiresAt > now) {
    return cachedConfig.value;
  }

  if (!forceRefresh && inFlightConfigPromise) {
    return inFlightConfigPromise;
  }

  const apiBaseUrl = getApiBaseUrl();
  if (!apiBaseUrl) {
    cachedConfig = {
      expiresAt: now + APP_CONFIG_TTL_MS,
      value: EMPTY_CONFIG,
    };
    return EMPTY_CONFIG;
  }

  inFlightConfigPromise = fetchJson<PublicAppConfig>(`${apiBaseUrl}/public/app-config`, undefined, 5000)
    .then((response) => {
      const normalized = normalizeConfig(response);
      cachedConfig = {
        expiresAt: Date.now() + APP_CONFIG_TTL_MS,
        value: normalized,
      };
      return normalized;
    })
    .catch(() => {
      cachedConfig = {
        expiresAt: Date.now() + 30_000,
        value: EMPTY_CONFIG,
      };
      return EMPTY_CONFIG;
    })
    .finally(() => {
      inFlightConfigPromise = null;
    });

  return inFlightConfigPromise;
}

export function clearPublicAppConfigCacheForTests(): void {
  cachedConfig = null;
  inFlightConfigPromise = null;
}
