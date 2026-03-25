import type { Task } from '../types';
import { getLanguage } from './preferencesService';
import { getCommuteRoute } from './preferencesService';
import { fetchPhoneCalendarTasks } from './phoneIntegrationService';
import { fetchCommuteTrafficSnapshot } from './trafficService';
import { translateContentValues } from './contentTranslationService';

export interface MorningBriefingData {
  heading: string;
  body: string;
  primaryChipLabel: string;
  secondaryChipLabel: string;
  secondaryChipAction: 'configure-route' | null;
}

type BriefingCopy = {
  noEvents: string;
  planYourDay: string;
  calendarClearToday: string;
  readyForDay: string;
  routeSaved: string;
  addRoute: string;
  todayWord: string;
  nextWord: string;
  atWord: string;
  calendarSingular: string;
  calendarPlural: string;
  calendarPluralMany: string;
  estimatedDriveTime: string;
  estimatedDistanceTime: string;
  trafficUnavailable: string;
};

const BRIEFING_COPY: Record<string, BriefingCopy> = {
  en: {
    noEvents: 'No events',
    planYourDay: 'Plan your day',
    calendarClearToday: 'Your calendar is clear today.',
    readyForDay: 'Ready for your day?',
    routeSaved: 'Route saved',
    addRoute: 'Add route',
    todayWord: 'Today',
    nextWord: 'Next',
    atWord: 'at',
    calendarSingular: 'calendar item',
    calendarPlural: 'calendar items',
    calendarPluralMany: 'calendar items',
    estimatedDriveTime: 'Estimated drive time on your commute',
    estimatedDistanceTime: 'Estimated commute time based on route distance',
    trafficUnavailable: 'Traffic data is currently unavailable',
  },
  hr: {
    noEvents: 'Nema događaja',
    planYourDay: 'Planirajte svoj dan',
    calendarClearToday: 'Vaš kalendar je danas slobodan.',
    readyForDay: 'Spremni za dan?',
    routeSaved: 'Ruta spremljena',
    addRoute: 'Dodaj rutu',
    todayWord: 'Danas',
    nextWord: 'Sljedeće',
    atWord: 'u',
    calendarSingular: 'stavku u kalendaru',
    calendarPlural: 'stavke u kalendaru',
    calendarPluralMany: 'stavki u kalendaru',
    estimatedDriveTime: 'Procijenjeno vrijeme vožnje na vašoj ruti',
    estimatedDistanceTime: 'Procijenjeno vrijeme putovanja prema udaljenosti rute',
    trafficUnavailable: 'Podaci o prometu trenutačno nisu dostupni',
  },
};

function getBriefingCopy(language: string): BriefingCopy {
  const normalized = normalizeLanguageCode(language);
  return BRIEFING_COPY[normalized] ?? BRIEFING_COPY.en;
}

function formatCountLabel(count: number, language: string): string {
  const copy = getBriefingCopy(language);
  if (count <= 0) {
    return copy.noEvents;
  }
  if (normalizeLanguageCode(language) === 'hr') {
    const mod10 = count % 10;
    const mod100 = count % 100;
    const noun =
      count === 1
        ? copy.calendarSingular
        : mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)
          ? copy.calendarPlural
          : copy.calendarPluralMany;
    return `${count} ${noun} danas`;
  }
  return `${count} ${count === 1 ? copy.calendarSingular : copy.calendarPlural} today`;
}

function normalizeLanguageCode(language: string | null | undefined): string {
  if (!language) {
    return 'en';
  }
  const normalized = language.trim().toLowerCase();
  return normalized.split(/[-_]/)[0] || 'en';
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

function formatBriefingDate(date: Date, language: string): string {
  return new Intl.DateTimeFormat(language || 'en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function buildCalendarSummary(
  tasks: Task[],
  language: string
): { heading: string; sentence: string; chip: string } {
  const sortedTasks = toSortedTasks(tasks);
  const now = new Date();
  const copy = getBriefingCopy(language);
  const todaysTasks = sortedTasks.filter((task) => {
    if (!task.dueAt) {
      return false;
    }
    const dueDate = new Date(task.dueAt);
    return !Number.isNaN(dueDate.getTime()) && isSameCalendarDay(dueDate, now);
  });

  if (sortedTasks.length === 0) {
    return {
      heading: copy.planYourDay,
      sentence: copy.calendarClearToday,
      chip: copy.noEvents,
    };
  }

  const next = sortedTasks[0];
  const nextTime = next && next.time ? ` ${copy.atWord} ${next.time}` : '';
  const nextDateValue = next.dueAt ? new Date(next.dueAt) : new Date();
  const nextDate = formatBriefingDate(nextDateValue, language);

  if (todaysTasks.length === 0) {
    return {
      heading: copy.planYourDay,
      sentence:
        normalizeLanguageCode(language) === 'hr'
          ? `${copy.calendarClearToday} ${copy.nextWord}: ${next.title} (${nextDate}${nextTime}).`
          : `${copy.calendarClearToday} ${copy.nextWord}: ${next.title} on ${nextDate}${nextTime}.`,
      chip: copy.noEvents,
    };
  }

  const todayDetails = todaysTasks
    .map((task) => {
      const taskTime = task.time ? ` ${copy.atWord} ${task.time}` : '';
      return `${task.title}${taskTime}`;
    })
    .join(', ');
  const todaySummary = `${copy.todayWord}: ${todayDetails}.`;

  const futureTask = sortedTasks.find(
    (task) => task.dueAt && !isSameCalendarDay(new Date(task.dueAt), now)
  );
  const futurePart = futureTask
    ? (() => {
        const futureTime = futureTask.time ? ` ${copy.atWord} ${futureTask.time}` : '';
        const futureDate = formatBriefingDate(
          futureTask.dueAt ? new Date(futureTask.dueAt) : new Date(),
          language
        );
        return normalizeLanguageCode(language) === 'hr'
          ? ` ${copy.nextWord}: ${futureTask.title} (${futureDate}${futureTime}).`
          : ` ${copy.nextWord}: ${futureTask.title} on ${futureDate}${futureTime}.`;
      })()
    : '';

  return {
    heading: copy.readyForDay,
    sentence:
      normalizeLanguageCode(language) === 'hr'
        ? `Imate ${formatCountLabel(todaysTasks.length, language)}. ${todaySummary}${futurePart}`
        : `You have ${formatCountLabel(todaysTasks.length, language)}. ${todaySummary}${futurePart}`,
    chip:
      todaysTasks.length === 1 && todaysTasks[0].time
        ? `${todaysTasks[0].time} • ${copy.todayWord}`
        : formatCountLabel(todaysTasks.length, language),
  };
}

function localizeTrafficSummary(summary: string, language: string, routeLabel: string): string {
  const copy = getBriefingCopy(language);
  const normalizedLanguage = normalizeLanguageCode(language);
  if (normalizedLanguage === 'en') {
    return summary;
  }
  const driveMatch = summary.match(/^Estimated drive time on your commute \((\d+)\s*min\)\.$/i);
  if (driveMatch) {
    return `${copy.estimatedDriveTime} (${driveMatch[1]} min).`;
  }
  const distanceMatch = summary.match(
    /^Estimated commute time based on route distance \((\d+)\s*min\)\.$/i
  );
  if (distanceMatch) {
    return `${copy.estimatedDistanceTime} (${distanceMatch[1]} min).`;
  }
  const unavailableMatch = summary.match(/^Traffic data is currently unavailable(?: for .+)?\.$/i);
  if (unavailableMatch) {
    return routeLabel
      ? `${copy.trafficUnavailable} za ${routeLabel}.`
      : `${copy.trafficUnavailable}.`;
  }
  return summary;
}

export async function fetchMorningBriefingData(): Promise<MorningBriefingData> {
  const preferredLanguage = normalizeLanguageCode(
    (await getLanguage().catch(() => null)) ?? 'en'
  );
  const copy = getBriefingCopy(preferredLanguage);
  const [calendarTasks, commuteRoute] = await Promise.all([
    fetchPhoneCalendarTasks(5).catch(() => []),
    getCommuteRoute().catch(() => null),
  ]);

  const calendar = buildCalendarSummary(calendarTasks.slice(0, 5), preferredLanguage);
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
    ? copy.routeSaved
    : copy.addRoute;

  const nextPayload: MorningBriefingData = {
    heading: calendar.heading,
    body: [
      calendar.sentence,
      shouldShowTrafficSummary
        ? localizeTrafficSummary(traffic.summary, preferredLanguage, traffic.routeLabel)
        : '',
    ]
      .filter(Boolean)
      .join(' '),
    primaryChipLabel: calendar.chip,
    secondaryChipLabel,
    secondaryChipAction: traffic.requiresRouteConfiguration ? 'configure-route' : null,
  };

  if (preferredLanguage === 'en' || preferredLanguage === 'hr') {
    return nextPayload;
  }

  const translations = await translateContentValues(preferredLanguage, [
    nextPayload.heading,
    nextPayload.body,
    nextPayload.primaryChipLabel,
    nextPayload.secondaryChipLabel,
  ]).catch(() => ({} as Record<string, string>));

  return {
    ...nextPayload,
    heading: translations[nextPayload.heading] ?? nextPayload.heading,
    body: translations[nextPayload.body] ?? nextPayload.body,
    primaryChipLabel:
      translations[nextPayload.primaryChipLabel] ?? nextPayload.primaryChipLabel,
    secondaryChipLabel:
      translations[nextPayload.secondaryChipLabel] ?? nextPayload.secondaryChipLabel,
  };
}
