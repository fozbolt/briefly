import type { Task } from '../types';
import { fetchJson } from './http';
import { fetchPhoneUpcomingTasks } from './phoneIntegrationService';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

interface BackendTask {
  id?: string;
  title?: string;
  subtitle?: string;
  dueAt?: string;
  completed?: boolean;
}

function formatTaskTime(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function addMinutes(base: Date, minutes: number): Date {
  return new Date(base.getTime() + minutes * 60 * 1000);
}

function buildFallbackTasks(): Task[] {
  const now = new Date();
  const weekday = now.toLocaleDateString(undefined, { weekday: 'long' });
  const nextHour = addMinutes(now, 45);
  const afternoon = addMinutes(now, 180);
  const evening = addMinutes(now, 420);

  return [
    {
      id: 'dynamic-task-1',
      title: 'Review your top updates',
      subtitle: `${weekday} briefing, weather, and priorities in one pass`,
      time: formatTaskTime(nextHour),
      done: false,
    },
    {
      id: 'dynamic-task-2',
      title: 'Clear urgent messages',
      subtitle: 'Reply to key inbox and chat items from today',
      time: formatTaskTime(afternoon),
      done: false,
    },
    {
      id: 'dynamic-task-3',
      title: 'Wrap up saved reads',
      subtitle: 'Finish saved articles, quotes, and notes before evening digest',
      time: formatTaskTime(evening),
      done: false,
    },
  ];
}

function toTask(item: BackendTask, index: number): Task {
  const dueDate = item.dueAt ? new Date(item.dueAt) : null;
  const validDue = dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : null;

  return {
    id: item.id ?? `task-${index}`,
    title: item.title?.trim() || 'Task',
    subtitle: item.subtitle?.trim() || 'Upcoming task',
    time: validDue ? formatTaskTime(validDue) : '',
    done: Boolean(item.completed),
    dueAt: validDue?.toISOString(),
  };
}

export async function fetchUpcomingTasks(limit = 3): Promise<Task[]> {
  const normalizedLimit = Math.max(1, limit);
  const nativeTasks = await fetchPhoneUpcomingTasks(normalizedLimit).catch(() => []);
  if (nativeTasks.length >= normalizedLimit) {
    return nativeTasks.slice(0, normalizedLimit);
  }

  if (API_BASE_URL) {
    try {
      const response = await fetchJson<{ tasks?: BackendTask[] } | BackendTask[]>(
        `${API_BASE_URL}/tasks/upcoming?limit=${normalizedLimit}`
      );

      const rawTasks = Array.isArray(response)
        ? response
        : Array.isArray(response.tasks)
        ? response.tasks
        : [];

      const mapped = rawTasks.map((item, index) => toTask(item, index)).slice(0, normalizedLimit);
      if (mapped.length > 0) {
        const merged = [...nativeTasks, ...mapped];
        return merged.slice(0, normalizedLimit);
      }
    } catch {
      // Fall through to local fallback.
    }
  }

  const fallback = buildFallbackTasks().slice(0, normalizedLimit);
  return [...nativeTasks, ...fallback].slice(0, normalizedLimit);
}
