import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  AuthServiceError,
  clearLocalAuthDataForTests,
  deleteCurrentAccount,
  getCurrentUserProfile,
  getPreferredDisplayName,
  loginWithEmail,
  loginWithOAuth,
  logout,
  registerWithEmail,
  updateCurrentUserProfile,
} from './authService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from './storage';
import { setIntegrationConnectionForTests } from './integrationService';
import { setProviderCredentials } from './integrationCredentialsService';
import { saveBriConversationStore } from './briConversationService';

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

describe('authService local auth', () => {
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearLocalAuthDataForTests();
  });

  it('registers a user, persists session, and exposes first-name display value', async () => {
    const result = await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });

    expect(result.email).toBe('filip@example.com');
    expect(result.fullName).toBe('Filip Ozbolt');

    const currentUser = await getCurrentUserProfile();
    expect(currentUser?.email).toBe('filip@example.com');
    expect(getPreferredDisplayName(currentUser)).toBe('Filip');
  });

  it('throws ACCOUNT_EXISTS when registering with an existing email', async () => {
    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });

    await expect(
      registerWithEmail({
        fullName: 'Filip Ozbolt',
        email: 'filip@example.com',
        password: 'test12345',
      })
    ).rejects.toMatchObject({
      code: 'ACCOUNT_EXISTS',
      message: 'Account already exists, please login.',
    } satisfies Partial<AuthServiceError>);
  });

  it('supports logout and login with valid credentials', async () => {
    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });
    await logout();

    const afterLogout = await getCurrentUserProfile();
    expect(afterLogout).toBeNull();

    const loginResult = await loginWithEmail({
      email: 'filip@example.com',
      password: 'test12345',
    });
    expect(loginResult.email).toBe('filip@example.com');

    const currentUser = await getCurrentUserProfile();
    expect(currentUser?.fullName).toBe('Filip Ozbolt');
  });

  it('keeps a user logged in until logout is called', async () => {
    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });

    const firstRead = await getCurrentUserProfile();
    const secondRead = await getCurrentUserProfile();
    expect(firstRead?.email).toBe('filip@example.com');
    expect(secondRead?.email).toBe('filip@example.com');

    await logout();
    const afterLogout = await getCurrentUserProfile();
    expect(afterLogout).toBeNull();
  });

  it('throws credential errors for unknown users and invalid password', async () => {
    await expect(
      loginWithEmail({
        email: 'missing@example.com',
        password: 'whatever',
      })
    ).rejects.toMatchObject({
      code: 'ACCOUNT_NOT_FOUND',
    } satisfies Partial<AuthServiceError>);

    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });
    await logout();

    await expect(
      loginWithEmail({
        email: 'filip@example.com',
        password: 'wrong-password',
      })
    ).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    } satisfies Partial<AuthServiceError>);
  });

  it('falls back to email-local-part when full name is unavailable', () => {
    expect(
      getPreferredDisplayName({
        id: '1',
        email: 'filip@test.com',
      })
    ).toBe('filip');
  });

  it('does not store plaintext passwords in local storage', async () => {
    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });

    const rawUsers = storageMap.get('briefly.auth.users.v1') ?? '[]';
    expect(rawUsers).not.toContain('test12345');
    const parsed = JSON.parse(rawUsers) as Array<Record<string, unknown>>;
    expect(typeof parsed[0]?.passwordHash).toBe('string');
    expect(typeof parsed[0]?.passwordSalt).toBe('string');
    expect(parsed[0]?.password).toBeUndefined();
  });

  it('migrates legacy plaintext password records to hashed passwords on successful login', async () => {
    storageMap.set(
      'briefly.auth.users.v1',
      JSON.stringify([
        {
          id: 'legacy-1',
          email: 'legacy@example.com',
          fullName: 'Legacy User',
          password: 'legacy-pass',
          createdAt: new Date().toISOString(),
        },
      ])
    );

    await loginWithEmail({
      email: 'legacy@example.com',
      password: 'legacy-pass',
    });

    const rawUsers = storageMap.get('briefly.auth.users.v1') ?? '[]';
    expect(rawUsers).not.toContain('"password":"legacy-pass"');
    const parsed = JSON.parse(rawUsers) as Array<Record<string, unknown>>;
    expect(typeof parsed[0]?.passwordHash).toBe('string');
    expect(typeof parsed[0]?.passwordSalt).toBe('string');
  });

  it('does not reuse an existing email user when OAuth login is requested', async () => {
    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });
    await logout();

    const oauthResult = await loginWithOAuth('google');
    expect(oauthResult.email).toBe('google@briefly.local');
    expect(oauthResult.email).not.toBe('filip@example.com');
  });

  it('clears integration tokens, provider secrets, and Bri conversations on logout', async () => {
    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });
    await setIntegrationConnectionForTests('slack', {
      connected: true,
      accessToken: 'slack-access-token',
    });
    await setProviderCredentials('messenger', {
      messengerPageToken: 'sensitive-token',
      messengerPageId: 'page-id',
      facebookAppSecret: 'sensitive-secret',
      facebookAppId: 'app-id',
    });
    await saveBriConversationStore({
      activeConversationId: 'conv-1',
      conversations: [
        {
          id: 'conv-1',
          title: 'Private conversation',
          updatedAt: new Date().toISOString(),
          messages: [
            {
              id: 'msg-1',
              sender: 'user',
              text: 'Sensitive user context',
              time: '10:10',
            },
          ],
        },
      ],
    });

    await logout();

    expect(storageMap.get('briefly.auth.session.v1')).toBeUndefined();
    expect(storageMap.get('briefly.integrations.v1')).toBeUndefined();
    expect(storageMap.get('briefly.integrations.credentials.v1')).toBeUndefined();
    expect(storageMap.get('briefly.bri.conversations.v1')).toBeUndefined();
  });

  it('updates current profile full name and display name', async () => {
    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });

    const updated = await updateCurrentUserProfile({ fullName: 'Filip Test' });
    expect(updated?.fullName).toBe('Filip Test');

    const profile = await getCurrentUserProfile();
    expect(profile?.fullName).toBe('Filip Test');
    expect(getPreferredDisplayName(profile)).toBe('Filip');
  });

  it('deletes current account and clears session', async () => {
    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });

    await deleteCurrentAccount();
    expect(await getCurrentUserProfile()).toBeNull();

    await expect(
      loginWithEmail({
        email: 'filip@example.com',
        password: 'test12345',
      })
    ).rejects.toMatchObject({
      code: 'ACCOUNT_NOT_FOUND',
    } satisfies Partial<AuthServiceError>);
  });
});

afterEach(() => {
  resetStorageAdapterForTests();
});
