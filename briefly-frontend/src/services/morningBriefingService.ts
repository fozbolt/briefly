import type { Task } from '../types';
import { getCommuteRoute } from './preferencesService';
import { fetchPhoneCalendarTasks } from './phoneIntegrationService';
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

function isSameCalendarDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function toSortedTasks(tasks: Task[]): Task[] {
  const fallbackTimestamp = Date.now() + 365 * 24 * 60 * 60 * 1000;
  return [...tasks].sort((left, right) => {
    const leftTime = left.dueAt ? new Date(left.dueAt).getTime() : fallbackTimestamp;
    const rightTime = right.dueAt ? new Date(right.dueAt).getTime() : fallbackTimestamp;
    return leftTime - rightTime;
  });
}

function buildCalendarSummary(tasks: Task[]): { heading: string; sentence: string; chip: string } {
  const sortedTasks = toSortedTasks(tasks);
  const now = new Date();
  const todaysTasks = sortedTasks.filter((task) => {
    if (!task.dueAt) {
      return false;
    }
    const dueDate = new Date(task.dueAt);
    return !Number.isNaN(dueDate.getTime()) && isSameCalendarDay(dueDate, now);
  });

  if (sortedTasks.length === 0) {
    return {
      heading: 'Plan your day',
      sentence: 'Your calendar is clear today.',
      chip: 'No events',
    };
  }

  const next = sortedTasks[0];
  const nextTime = next.time ? ` at ${next.time}` : '';
  const nextDateValue = next.dueAt ? new Date(next.dueAt) : new Date();
  const nextDate = nextDateValue.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  if (todaysTasks.length === 0) {
    return {
      heading: 'Plan your day',
      sentence: `Your calendar is clear today. Next: ${next.title} on ${nextDate}${nextTime}.`,
      chip: 'No events',
    };
  }

  const todaysNext = todaysTasks[0];
  const todaysNextTime = todaysNext.time ? ` at ${todaysNext.time}` : '';
  const todaySummary = `Today: ${todaysNext.title}${todaysNextTime}.`;

  return {
    heading: 'Ready for your day?',
    sentence: `You have ${todaysTasks.length} calendar item${
      todaysTasks.length === 1 ? '' : 's'
    } today. ${todaySummary} Next: ${next.title} on ${nextDate}${nextTime}.`,
    chip:
      todaysTasks.length === 1 && todaysNext.time
        ? `${todaysNext.time} • Today`
        : formatCountLabel(todaysTasks.length),
  };
}

export async function fetchMorningBriefingData(): Promise<MorningBriefingData> {
  const [calendarTasks, commuteRoute] = await Promise.all([
    fetchPhoneCalendarTasks(5).catch(() => []),
    getCommuteRoute().catch(() => null),
  ]);

  const calendar = buildCalendarSummary(calendarTasks.slice(0, 5));
  const traffic = await fetchCommuteTrafficSnapshot(commuteRoute).catch(() => ({
    routeLabel: '',
    summary: 'Traffic data is currently unavailable.',
    chipLabel: 'Traffic n/a',
    trafficLevel: 'Traffic unavailable' as const,
    source: 'none' as const,
    requiresRouteConfiguration: false,
  }));

  const shouldShowTrafficSummary =
    traffic.trafficLevel !== 'Traffic unavailable' && !traffic.requiresRouteConfiguration;
  const secondaryChipLabel = traffic.requiresRouteConfiguration
    ? traffic.chipLabel
    : shouldShowTrafficSummary
    ? traffic.chipLabel
    : commuteRoute
    ? 'Route saved'
    : 'Add route';

  return {
    heading: calendar.heading,
    body: [calendar.sentence, shouldShowTrafficSummary ? traffic.summary : '']
      .filter(Boolean)
      .join(' '),
    primaryChipLabel: calendar.chip,
    secondaryChipLabel,
    secondaryChipAction: traffic.requiresRouteConfiguration ? 'configure-route' : null,
  };
}
