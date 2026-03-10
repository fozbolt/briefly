import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  AuthServiceError,
  clearLocalAuthDataForTests,
  getCurrentUserProfile,
  getPreferredDisplayName,
  loginWithEmail,
  logout,
  registerWithEmail,
} from './authService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from './storage';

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
});

afterEach(() => {
  resetStorageAdapterForTests();
});
