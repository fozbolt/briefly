import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetStorageAdapterForTests } from './storage';

const ORIGINAL_ENV = { ...process.env };

const notificationMocks = vi.hoisted(() => ({
  setNotificationHandler: vi.fn(),
  getPermissionsAsync: vi.fn(),
  requestPermissionsAsync: vi.fn(),
  setNotificationChannelAsync: vi.fn(),
  getExpoPushTokenAsync: vi.fn(),
  scheduleNotificationAsync: vi.fn(),
  AndroidImportance: {
    DEFAULT: 'DEFAULT',
  },
}));

const httpMocks = vi.hoisted(() => ({
  fetchJson: vi.fn(),
  postJson: vi.fn(),
}));

const authMocks = vi.hoisted(() => ({
  getCurrentAuthToken: vi.fn(),
}));

const preferenceMocks = vi.hoisted(() => ({
  getSelectedPortfolioSymbols: vi.fn(),
}));

vi.mock('expo-notifications', () => notificationMocks);
vi.mock('react-native', () => ({
  Platform: {
    OS: 'ios',
  },
}));
vi.mock('./http', () => httpMocks);
vi.mock('./authService', () => authMocks);
vi.mock('./preferencesService', () => preferenceMocks);

describe('notificationService', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    resetStorageAdapterForTests();
    process.env = {
      ...ORIGINAL_ENV,
      EXPO_PUBLIC_API_BASE_URL: 'https://api.example.com',
    };
    notificationMocks.getPermissionsAsync.mockResolvedValue({ status: 'granted' });
    notificationMocks.requestPermissionsAsync.mockResolvedValue({ status: 'granted' });
    notificationMocks.setNotificationChannelAsync.mockResolvedValue(undefined);
    notificationMocks.getExpoPushTokenAsync.mockResolvedValue({
      data: 'ExponentPushToken[test-token]',
    });
    notificationMocks.scheduleNotificationAsync.mockResolvedValue('local-preview');
    authMocks.getCurrentAuthToken.mockResolvedValue('token-123');
    preferenceMocks.getSelectedPortfolioSymbols.mockResolvedValue(['AAPL']);
    httpMocks.postJson.mockImplementation(async (url: string) => {
      if (url.endsWith('/alerts/price/device')) {
        return { registered: true, devices: 1 };
      }
      if (url.endsWith('/alerts/price/test')) {
        return { sent: true, devices: 1 };
      }
      throw new Error(`Unhandled POST ${url}`);
    });
    httpMocks.fetchJson.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/alerts/price') && init?.method === 'PUT') {
        return {
          enabled: true,
          thresholdPercent: 4,
          trackedAssets: ['AAPL'],
          devicesRegistered: 1,
        };
      }
      if (url.endsWith('/alerts/price') && init?.method === 'GET') {
        return {
          enabled: true,
          thresholdPercent: 4,
          trackedAssets: ['AAPL'],
          devicesRegistered: 1,
        };
      }
      if (url.endsWith('/alerts/price/device') && init?.method === 'DELETE') {
        return { removed: true, devices: 0 };
      }
      throw new Error(`Unhandled ${init?.method ?? 'GET'} ${url}`);
    });
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    resetStorageAdapterForTests();
  });

  it('enables price alerts with Expo token registration and backend sync', async () => {
    const { enablePriceAlerts, getPriceAlertSettings } = await import('./notificationService');

    const result = await enablePriceAlerts({
      trackedSymbols: ['aapl'],
      thresholdPercent: 4,
    });

    expect(result).toEqual({
      enabled: true,
      synced: true,
      devicesRegistered: 1,
      message: undefined,
    });
    expect(notificationMocks.getExpoPushTokenAsync).toHaveBeenCalledWith({
      projectId: '2be43030-f0fd-4b43-a8ca-d741c711f3f4',
    });
    expect(httpMocks.postJson).toHaveBeenCalledWith(
      expect.stringMatching(/\/alerts\/price\/device$/),
      expect.objectContaining({
        expoPushToken: 'ExponentPushToken[test-token]',
        platform: expect.any(String),
      }),
      {
        headers: expect.objectContaining({
          Authorization: 'Bearer token-123',
          'Content-Type': 'application/json',
        }),
      },
    );

    const settings = await getPriceAlertSettings();
    expect(settings.enabled).toBe(true);
    expect(settings.thresholdPercent).toBe(4);
    expect(settings.trackedAssets).toEqual(['AAPL']);
    expect(settings.synced).toBe(true);
  });

  it('falls back to a local preview notification when remote test push fails', async () => {
    httpMocks.postJson.mockImplementation(async (url: string) => {
      if (url.endsWith('/alerts/price/device')) {
        return { registered: true, devices: 1 };
      }
      if (url.endsWith('/alerts/price/test')) {
        throw new Error('Remote push unavailable');
      }
      throw new Error(`Unhandled POST ${url}`);
    });

    const { enablePriceAlerts, sendPriceAlertTestNotification } = await import('./notificationService');
    await enablePriceAlerts({
      trackedSymbols: ['AAPL'],
      thresholdPercent: 4,
    });

    const sent = await sendPriceAlertTestNotification();

    expect(sent).toBe(true);
    expect(notificationMocks.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });
});
