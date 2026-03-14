import type { Task } from '../types';
import { fetchPhoneUpcomingTasks } from './phoneIntegrationService';

export async function fetchUpcomingTasks(limit = 3): Promise<Task[]> {
  const normalizedLimit = Math.max(1, limit);
  const nativeTasks = await fetchPhoneUpcomingTasks(normalizedLimit).catch(() => []);
  return nativeTasks.slice(0, normalizedLimit);
}
