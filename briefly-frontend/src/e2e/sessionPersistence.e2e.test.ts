import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearLocalAuthDataForTests,
  getCurrentUserProfile,
  logout,
  registerWithEmail,
} from '../services/authService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from '../services/storage';
import { resolveStartupRoute } from '../navigation/startupRoute';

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

describe('auth session persistence', () => {
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearLocalAuthDataForTests();
  });

  afterEach(() => {
    resetStorageAdapterForTests();
  });

  it('keeps user logged in on startup until explicit logout', async () => {
    expect(await resolveStartupRoute()).toBe('InterestsDiscovery');

    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'secret123',
    });

    const firstSessionRead = await getCurrentUserProfile();
    const secondSessionRead = await getCurrentUserProfile();
    expect(firstSessionRead?.email).toBe('filip@example.com');
    expect(secondSessionRead?.email).toBe('filip@example.com');
    expect(await resolveStartupRoute()).toBe('MainTabs');

    await logout();

    expect(await getCurrentUserProfile()).toBeNull();
    expect(await resolveStartupRoute()).toBe('InterestsDiscovery');
  });
});
