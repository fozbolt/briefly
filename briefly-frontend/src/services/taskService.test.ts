import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '../types';

const { mockFetchPhoneUpcomingTasks, mockFetchJson } = vi.hoisted(() => ({
  mockFetchPhoneUpcomingTasks: vi.fn(),
  mockFetchJson: vi.fn(),
}));

vi.mock('./phoneIntegrationService', () => ({
  fetchPhoneUpcomingTasks: (...args: unknown[]) => mockFetchPhoneUpcomingTasks(...args),
}));

vi.mock('./http', () => ({
  fetchJson: (...args: unknown[]) => mockFetchJson(...args),
}));

describe('taskService', () => {
  beforeEach(() => {
    vi.resetModules();
    mockFetchPhoneUpcomingTasks.mockReset();
    mockFetchJson.mockReset();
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
    expect(mockFetchJson).not.toHaveBeenCalled();
  });

  it('merges native and backend tasks when API is configured', async () => {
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
    mockFetchJson.mockResolvedValueOnce({
      tasks: [
        {
          id: 'backend-1',
          title: 'Backend task',
          subtitle: 'Synced from API',
          dueAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          completed: false,
        },
      ],
    });

    const { fetchUpcomingTasks } = await import('./taskService');
    const tasks = await fetchUpcomingTasks(3);

    expect(tasks[0]?.id).toBe('native-1');
    expect(tasks.some((task) => task.id === 'backend-1')).toBe(true);
    expect(mockFetchJson).toHaveBeenCalledWith(
      'https://api.briefly.local/tasks/upcoming?limit=3'
    );
  });
});
