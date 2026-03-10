import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearProviderCredentialsForTests,
  setProviderCredentials,
} from '../services/integrationCredentialsService';
import { getProviderSetupStatus } from '../services/integrationService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from '../services/storage';

function createMemoryAdapter() {
  const map = new Map<string, string>();
  return {
    getItem: async (key: string) => map.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: async (key: string) => {
      map.delete(key);
    },
  };
}

describe('e2e integration setup flow', () => {
  const originalEnv = { ...process.env };

  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearProviderCredentialsForTests();
    process.env = { ...originalEnv };
    delete process.env.EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_SLACK_USER_TOKEN;
    delete process.env.EXPO_PUBLIC_SLACK_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_SLACK_CLIENT_SECRET;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetStorageAdapterForTests();
  });

  it('moves from missing setup to ready after runtime credential save', async () => {
    const beforeGoogle = await getProviderSetupStatus('gmail');
    expect(beforeGoogle.ready).toBe(false);

    await setProviderCredentials('gmail', {
      googleClientId: 'runtime-google-client-id',
    });
    const afterGoogle = await getProviderSetupStatus('gmail');
    expect(afterGoogle.ready).toBe(true);

    const beforeSlack = await getProviderSetupStatus('slack');
    expect(beforeSlack.ready).toBe(false);

    await setProviderCredentials('slack', {
      slackUserToken: 'xoxp-runtime-token',
    });
    const afterSlack = await getProviderSetupStatus('slack');
    expect(afterSlack.ready).toBe(true);
    expect(afterSlack.mode).toBe('token');
  });
});
