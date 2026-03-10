import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearProviderCredentialsForTests,
  getProviderCredentials,
  setProviderCredentials,
} from './integrationCredentialsService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from './storage';

let storageMap = new Map<string, string>();

function createMemoryAdapter() {
  storageMap = new Map<string, string>();
  return {
    getItem: async (key: string) => storageMap.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      storageMap.set(key, value);
    },
    removeItem: async (key: string) => {
      storageMap.delete(key);
    },
  };
}

describe('integrationCredentialsService', () => {
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearProviderCredentialsForTests();
  });

  afterEach(() => {
    resetStorageAdapterForTests();
  });

  it('saves and reads provider credentials', async () => {
    await setProviderCredentials('gmail', {
      googleClientId: 'client-123',
    });
    const creds = await getProviderCredentials('gmail');
    expect(creds.googleClientId).toBe('client-123');
  });

  it('normalizes empty values to undefined', async () => {
    await setProviderCredentials('slack', {
      slackClientId: 'abc',
      slackClientSecret: '',
    });
    const creds = await getProviderCredentials('slack');
    expect(creds.slackClientId).toBe('abc');
    expect(creds.slackClientSecret).toBeUndefined();
  });

  it('keeps sensitive credentials out of persisted storage', async () => {
    await setProviderCredentials('messenger', {
      facebookAppId: 'app-id',
      facebookAppSecret: 'super-secret',
      messengerPageToken: 'page-token',
      messengerPageId: 'page-id',
    });

    const raw = storageMap.get('briefly.integrations.credentials.v1') ?? '';
    expect(raw).toContain('app-id');
    expect(raw).toContain('page-id');
    expect(raw).not.toContain('super-secret');
    expect(raw).not.toContain('page-token');
  });
});
