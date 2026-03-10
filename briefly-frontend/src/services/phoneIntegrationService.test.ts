import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as Calendar from 'expo-calendar';
import {
  clearPhoneIntegrationsForTests,
  connectPhoneIntegration,
  disconnectPhoneIntegration,
  fetchPhoneUpcomingTasks,
  getPhoneIntegrationConnections,
  setPhoneIntegrationConnectionForTests,
} from './phoneIntegrationService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from './storage';

vi.mock('expo-calendar', () => ({
  EntityTypes: {
    EVENT: 'event',
    REMINDER: 'reminder',
  },
  requestCalendarPermissionsAsync: vi.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  })),
  requestRemindersPermissionsAsync: vi.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  })),
  getCalendarsAsync: vi.fn(async () => [{ id: 'default-calendar' }]),
  getEventsAsync: vi.fn(async () => []),
  getRemindersAsync: vi.fn(async () => []),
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

describe('phoneIntegrationService', () => {
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearPhoneIntegrationsForTests();
    vi.clearAllMocks();
  });

  afterEach(() => {
    resetStorageAdapterForTests();
  });

  it('connects phone schedule after calendar permission is granted', async () => {
    const requestCalendarPermissionsAsync = vi.mocked(
      Calendar.requestCalendarPermissionsAsync
    );
    requestCalendarPermissionsAsync.mockResolvedValueOnce({
      status: 'granted' as any,
      granted: true,
      canAskAgain: true,
      expires: 'never',
    });

    const connection = await connectPhoneIntegration('phone-schedule');
    const state = await getPhoneIntegrationConnections();

    expect(connection.connected).toBe(true);
    expect(state['phone-schedule'].permission).toBe('granted');
    expect(requestCalendarPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('stores denied status when reminders permission is rejected', async () => {
    const requestRemindersPermissionsAsync = vi.mocked(
      Calendar.requestRemindersPermissionsAsync
    );
    requestRemindersPermissionsAsync.mockResolvedValueOnce({
      status: 'denied' as any,
      granted: false,
      canAskAgain: false,
      expires: 'never',
    });

    await expect(connectPhoneIntegration('phone-todos')).rejects.toThrow(
      'Reminders permission denied'
    );

    const state = await getPhoneIntegrationConnections();
    expect(state['phone-todos'].connected).toBe(false);
    expect(state['phone-todos'].permission).toBe('denied');
  });

  it('returns upcoming tasks from calendar events and reminders', async () => {
    const now = Date.now();
    await setPhoneIntegrationConnectionForTests('phone-schedule', {
      connected: true,
      permission: 'granted',
    });
    await setPhoneIntegrationConnectionForTests('phone-todos', {
      connected: true,
      permission: 'granted',
    });

    const getCalendarsAsync = vi.mocked(Calendar.getCalendarsAsync);
    getCalendarsAsync.mockImplementation(async (entityType: unknown) => {
      if (entityType === Calendar.EntityTypes.EVENT) {
        return [{ id: 'events-calendar' }] as any;
      }
      return [{ id: 'reminders-calendar' }] as any;
    });

    const getEventsAsync = vi.mocked(Calendar.getEventsAsync);
    getEventsAsync.mockResolvedValueOnce([
      {
        id: 'evt-1',
        title: 'Standup',
        startDate: new Date(now + 60 * 60 * 1000).toISOString(),
        notes: 'Engineering team sync',
      },
    ] as any);

    const getRemindersAsync = vi.mocked(Calendar.getRemindersAsync);
    getRemindersAsync.mockResolvedValueOnce([
      {
        id: 'rem-1',
        title: 'Buy groceries',
        dueDate: new Date(now + 2 * 60 * 60 * 1000).toISOString(),
        completed: false,
      },
    ] as any);

    const tasks = await fetchPhoneUpcomingTasks(5);

    expect(tasks).toHaveLength(2);
    expect(tasks[0]?.title).toBe('Standup');
    expect(tasks[1]?.title).toBe('Buy groceries');
  });

  it('disconnects an already connected phone integration', async () => {
    await setPhoneIntegrationConnectionForTests('phone-schedule', {
      connected: true,
      permission: 'granted',
    });

    await disconnectPhoneIntegration('phone-schedule');
    const state = await getPhoneIntegrationConnections();

    expect(state['phone-schedule'].connected).toBe(false);
  });
});
