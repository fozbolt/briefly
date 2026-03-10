import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockPostJson } = vi.hoisted(() => ({
  mockPostJson: vi.fn(),
}));

vi.mock('./http', () => ({
  postJson: (...args: unknown[]) => mockPostJson(...args),
}));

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

describe('authService API fallback', () => {
  beforeEach(async () => {
    vi.resetModules();
    mockPostJson.mockReset();
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.briefly.local';

    const storage = await import('./storage');
    storage.setStorageAdapterForTests(createMemoryAdapter());
  });

  afterEach(async () => {
    const storage = await import('./storage');
    storage.resetStorageAdapterForTests();
    delete process.env.EXPO_PUBLIC_API_BASE_URL;
  });

  it('falls back to local registration when backend returns a transient error', async () => {
    mockPostJson.mockRejectedValueOnce(
      new Error('HTTP 500 for https://api.briefly.local/auth/register: Unable to sign up right now')
    );

    const auth = await import('./authService');
    await auth.clearLocalAuthDataForTests();

    const result = await auth.registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'test12345',
    });

    expect(result.email).toBe('filip@example.com');
    const session = await auth.getCurrentUserProfile();
    expect(session?.email).toBe('filip@example.com');
  });

  it('maps backend duplicate-account detail to ACCOUNT_EXISTS', async () => {
    mockPostJson.mockRejectedValueOnce(
      new Error('HTTP 400 for https://api.briefly.local/auth/register: Account already exists')
    );

    const auth = await import('./authService');
    await auth.clearLocalAuthDataForTests();

    await expect(
      auth.registerWithEmail({
        fullName: 'Filip Ozbolt',
        email: 'filip@example.com',
        password: 'test12345',
      })
    ).rejects.toMatchObject({
      code: 'ACCOUNT_EXISTS',
      message: 'Account already exists, please login.',
    });
  });
});
