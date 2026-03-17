import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';
import type { IntegrationProvider } from './integrationService';

const CREDENTIALS_KEY = 'briefly.integrations.credentials.v1';

export interface ProviderCredentials {
  googleClientId?: string;
  microsoftClientId?: string;
  microsoftTenantId?: string;
  linkedinClientId?: string;
  slackClientId?: string;
  slackClientSecret?: string;
  slackScopes?: string;
  slackUserToken?: string;
  facebookAppId?: string;
  facebookAppSecret?: string;
  facebookScopes?: string;
  messengerPageToken?: string;
  messengerPageId?: string;
  messengerPageName?: string;
}

export type CredentialsState = Record<IntegrationProvider, ProviderCredentials>;

type SensitiveCredentialKey =
  | 'slackClientSecret'
  | 'slackUserToken'
  | 'facebookAppSecret'
  | 'messengerPageToken';

const SENSITIVE_CREDENTIAL_KEYS: SensitiveCredentialKey[] = [
  'slackClientSecret',
  'slackUserToken',
  'facebookAppSecret',
  'messengerPageToken',
];

function normalizeString(input?: string): string | undefined {
  const value = input?.trim();
  return value ? value : undefined;
}

function createDefaultState(): CredentialsState {
  return {
    gmail: {},
    outlook: {},
    slack: {},
    messenger: {},
    linkedin: {},
  };
}

const volatileSensitiveState: CredentialsState = createDefaultState();

function isSensitiveCredentialKey(key: keyof ProviderCredentials): key is SensitiveCredentialKey {
  return SENSITIVE_CREDENTIAL_KEYS.includes(key as SensitiveCredentialKey);
}

function normalizeCredentials(raw: unknown): CredentialsState {
  const defaults = createDefaultState();

  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const parsed = raw as Partial<Record<IntegrationProvider, ProviderCredentials>>;
  (Object.keys(defaults) as IntegrationProvider[]).forEach((provider) => {
    const candidate = parsed[provider];
    if (!candidate || typeof candidate !== 'object') {
      return;
    }

    defaults[provider] = {
      googleClientId: normalizeString(candidate.googleClientId),
      microsoftClientId: normalizeString(candidate.microsoftClientId),
      microsoftTenantId: normalizeString(candidate.microsoftTenantId),
      linkedinClientId: normalizeString(candidate.linkedinClientId),
      slackClientId: normalizeString(candidate.slackClientId),
      slackScopes: normalizeString(candidate.slackScopes),
      facebookAppId: normalizeString(candidate.facebookAppId),
      facebookScopes: normalizeString(candidate.facebookScopes),
      messengerPageId: normalizeString(candidate.messengerPageId),
      messengerPageName: normalizeString(candidate.messengerPageName),
    };
  });

  return defaults;
}

async function readPersistedCredentials(): Promise<CredentialsState> {
  const raw = await storageGetItem(CREDENTIALS_KEY);
  if (!raw) {
    return createDefaultState();
  }
  try {
    return normalizeCredentials(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

async function writeCredentials(state: CredentialsState): Promise<void> {
  await storageSetItem(CREDENTIALS_KEY, JSON.stringify(state));
}

function mergeWithVolatileSensitive(state: CredentialsState): CredentialsState {
  const merged = createDefaultState();
  (Object.keys(merged) as IntegrationProvider[]).forEach((provider) => {
    merged[provider] = {
      ...state[provider],
      ...volatileSensitiveState[provider],
    };
  });
  return merged;
}

export async function getProviderCredentials(provider: IntegrationProvider): Promise<ProviderCredentials> {
  const state = mergeWithVolatileSensitive(await readPersistedCredentials());
  return state[provider];
}

export async function setProviderCredentials(
  provider: IntegrationProvider,
  patch: ProviderCredentials
): Promise<ProviderCredentials> {
  const persisted = await readPersistedCredentials();
  const normalizedPatch = Object.fromEntries(
    Object.entries(patch).map(([key, value]) => [key, normalizeString(value)])
  ) as ProviderCredentials;

  const nextPersisted: ProviderCredentials = { ...persisted[provider] };
  const nextSensitive: ProviderCredentials = { ...volatileSensitiveState[provider] };

  (Object.keys(normalizedPatch) as Array<keyof ProviderCredentials>).forEach((key) => {
    const value = normalizedPatch[key];
    if (isSensitiveCredentialKey(key)) {
      nextSensitive[key] = value;
    } else {
      nextPersisted[key] = value;
    }
  });

  persisted[provider] = nextPersisted;
  volatileSensitiveState[provider] = nextSensitive;
  await writeCredentials(persisted);
  return {
    ...persisted[provider],
    ...volatileSensitiveState[provider],
  };
}

export async function getAllProviderCredentials(): Promise<CredentialsState> {
  return mergeWithVolatileSensitive(await readPersistedCredentials());
}

export async function clearProviderCredentialsForTests(): Promise<void> {
  await storageRemoveItem(CREDENTIALS_KEY);
  const defaults = createDefaultState();
  (Object.keys(defaults) as IntegrationProvider[]).forEach((provider) => {
    volatileSensitiveState[provider] = {};
  });
}

export async function clearProviderCredentialsForSecurity(): Promise<void> {
  await clearProviderCredentialsForTests();
}
