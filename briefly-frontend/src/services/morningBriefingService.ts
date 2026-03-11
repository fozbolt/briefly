import type { Task } from '../types';
import { getCommuteRoute } from './preferencesService';
import { fetchPhoneUpcomingTasks } from './phoneIntegrationService';
import { fetchUpcomingTasks } from './taskService';
import { fetchCommuteTrafficSnapshot } from './trafficService';

export interface MorningBriefingData {
  heading: string;
  body: string;
  primaryChipLabel: string;
  secondaryChipLabel: string;
  secondaryChipAction: 'configure-route' | null;
}

function formatCountLabel(count: number): string {
  if (count <= 0) {
    return 'No events';
  }
  return `${count} event${count === 1 ? '' : 's'} today`;
}

function buildCalendarSummary(tasks: Task[]): { heading: string; sentence: string; chip: string } {
  if (tasks.length === 0) {
    return {
      heading: 'Plan your day',
      sentence: 'No upcoming calendar events found. Connect your calendar to personalize this briefing.',
      chip: 'No events',
    };
  }

  const next = tasks[0];
  const nextTime = next.time ? ` at ${next.time}` : '';
  return {
    heading: 'Ready for your day?',
    sentence: `You have ${tasks.length} calendar item${
      tasks.length === 1 ? '' : 's'
    } today. Next: ${next.title}${nextTime}.`,
    chip: formatCountLabel(tasks.length),
  };
}

export async function fetchMorningBriefingData(): Promise<MorningBriefingData> {
  const [phoneTasks, fallbackTasks, commuteRoute] = await Promise.all([
    fetchPhoneUpcomingTasks(5).catch(() => []),
    fetchUpcomingTasks(5).catch(() => []),
    getCommuteRoute().catch(() => null),
  ]);

  const tasks = (phoneTasks.length > 0 ? phoneTasks : fallbackTasks).slice(0, 5);
  const calendar = buildCalendarSummary(tasks);
  const traffic = await fetchCommuteTrafficSnapshot(commuteRoute).catch(() => ({
    routeLabel: '',
    summary: 'Traffic data is currently unavailable.',
    chipLabel: 'Traffic n/a',
    trafficLevel: 'Traffic unavailable' as const,
    source: 'none' as const,
    requiresRouteConfiguration: false,
  }));

  return {
    heading: calendar.heading,
    body: `${calendar.sentence} ${traffic.summary}`,
    primaryChipLabel: calendar.chip,
    secondaryChipLabel: traffic.chipLabel,
    secondaryChipAction: traffic.requiresRouteConfiguration ? 'configure-route' : null,
  };
}
