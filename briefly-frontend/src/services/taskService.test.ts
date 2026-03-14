import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '../types';

const { mockFetchPhoneUpcomingTasks } = vi.hoisted(() => ({
  mockFetchPhoneUpcomingTasks: vi.fn(),
}));

vi.mock('./phoneIntegrationService', () => ({
  fetchPhoneUpcomingTasks: (...args: unknown[]) => mockFetchPhoneUpcomingTasks(...args),
}));

describe('taskService', () => {
  beforeEach(() => {
    vi.resetModules();
    mockFetchPhoneUpcomingTasks.mockReset();
    delete process.env.EXPO_PUBLIC_API_BASE_URL;
  });

  it('returns native phone tasks first when enough tasks are available', async () => {
    const nativeTasks: Task[] = [
      {
        id: 'native-1',
        title: 'Calendar sync task',
        subtitle: 'From phone calendar',
        time: '9:00 AM',
        done: false,
      },
      {
        id: 'native-2',
        title: 'Reminder sync task',
        subtitle: 'From reminders',
        time: '10:00 AM',
        done: false,
      },
    ];
    mockFetchPhoneUpcomingTasks.mockResolvedValueOnce(nativeTasks);

    const { fetchUpcomingTasks } = await import('./taskService');
    const tasks = await fetchUpcomingTasks(2);

    expect(tasks).toEqual(nativeTasks);
  });

  it('returns only native tasks even when backend API is configured', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.briefly.local';
    mockFetchPhoneUpcomingTasks.mockResolvedValueOnce([
      {
        id: 'native-1',
        title: 'Standup',
        subtitle: 'Phone calendar',
        time: '9:30 AM',
        done: false,
      },
    ]);

    const { fetchUpcomingTasks } = await import('./taskService');
    const tasks = await fetchUpcomingTasks(3);

    expect(tasks).toEqual([
      {
        id: 'native-1',
        title: 'Standup',
        subtitle: 'Phone calendar',
        time: '9:30 AM',
        done: false,
      },
    ]);
  });

  it('returns an empty list when there are no native tasks', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.briefly.local';
    mockFetchPhoneUpcomingTasks.mockResolvedValueOnce([]);

    const { fetchUpcomingTasks } = await import('./taskService');
    const tasks = await fetchUpcomingTasks(3);

    expect(tasks).toEqual([]);
  });
});
