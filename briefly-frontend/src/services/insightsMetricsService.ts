import type { SavedDigestItem } from './savedItemsService';
import type {
  FocusAreaSelections,
  NewsCategoryPreference,
  QuoteFactPreferences,
} from './preferencesService';
import type { DigestHistoryEvent } from './digestHistoryService';

const EVENT_XP_WEIGHTS: Record<DigestHistoryEvent['type'], number> = {
  snapshot: 1,
  click: 3,
  open: 4,
  save: 6,
};

export interface InsightsSnapshot {
  summariesCount: number;
  timeSavedMinutes: number;
  streak: number;
  xp: number;
  level: string;
  nextLevel: string;
  favoriteTopics: string[];
}

function getUniqueInteractionCount(history: DigestHistoryEvent[]): number {
  const unique = new Set(
    history
      .filter((event) => event.type !== 'snapshot')
      .map((event) => event.itemId?.trim() || event.title?.trim() || '')
      .filter(Boolean)
  );
  return unique.size;
}

function getSnapshotSessionCount(history: DigestHistoryEvent[]): number {
  return history.filter((event) => event.type === 'snapshot').length;
}

function getMeaningfulInteractionCount(history: DigestHistoryEvent[]): number {
  return history.filter((event) => event.type === 'open' || event.type === 'save').length;
}

function extractWeightedTopics(
  history: DigestHistoryEvent[],
  newsPreferences: NewsCategoryPreference[],
  quoteFactPreferences: QuoteFactPreferences,
  focusAreas: FocusAreaSelections
): string[] {
  const weights = new Map<string, number>();

  newsPreferences
    .filter((item) => item.quantity > 0)
    .forEach((item) => {
      weights.set(item.name, (weights.get(item.name) ?? 0) + item.quantity * 2);
    });

  [...quoteFactPreferences.quoteCategories, ...quoteFactPreferences.factCategories].forEach(
    (item) => {
      weights.set(item, (weights.get(item) ?? 0) + 2);
    }
  );

  focusAreas.selectedAreaIds.forEach((item) => {
    weights.set(item, (weights.get(item) ?? 0) + 2);
  });

  history.forEach((event) => {
    const topic = event.topic?.trim() || event.section?.trim() || '';
    if (!topic) {
      return;
    }
    weights.set(topic, (weights.get(topic) ?? 0) + EVENT_XP_WEIGHTS[event.type]);
  });

  return [...weights.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 5)
    .map(([topic]) => topic);
}

function getHistoryStreak(history: DigestHistoryEvent[]): number {
  const uniqueDays = Array.from(
    new Set(history.map((event) => new Date(event.createdAt).toISOString().slice(0, 10)))
  ).sort((left, right) => (left < right ? 1 : -1));

  if (uniqueDays.length === 0) {
    return 1;
  }

  let streak = 0;
  let cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  for (const day of uniqueDays) {
    const expected = cursor.toISOString().slice(0, 10);
    if (day !== expected) {
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return Math.max(1, streak);
}

export function getDisplayLevel(xp: number): string {
  if (xp >= 700) return 'Scholar';
  if (xp >= 380) return 'Strategist';
  return 'Explorer';
}

export function getNextLevel(xp: number): string {
  if (xp >= 700) return 'Mastery';
  if (xp >= 380) return 'Scholar';
  return 'Strategist';
}

export function toTimeSaved(minutes: number): string {
  const safeMinutes = Math.max(0, minutes);
  const hours = Math.floor(safeMinutes / 60);
  const rem = safeMinutes % 60;
  return `${hours}h ${String(rem).padStart(2, '0')}m`;
}

export function buildInsightsSnapshot(input: {
  history: DigestHistoryEvent[];
  savedItems: SavedDigestItem[];
  inboxCount: number;
  newsPreferences: NewsCategoryPreference[];
  quoteFactPreferences: QuoteFactPreferences;
  focusAreas: FocusAreaSelections;
}): InsightsSnapshot {
  const snapshotSessions = getSnapshotSessionCount(input.history);
  const engagedItems = getUniqueInteractionCount(input.history);
  const meaningfulInteractions = getMeaningfulInteractionCount(input.history);
  const activeInterestCount = new Set([
    ...input.newsPreferences.filter((item) => item.quantity > 0).map((item) => item.id),
    ...input.quoteFactPreferences.quoteCategories.map((item) => item.toLowerCase()),
    ...input.quoteFactPreferences.factCategories.map((item) => item.toLowerCase()),
    ...input.focusAreas.selectedAreaIds.map((item) => item.toLowerCase()),
  ]).size;

  const summariesCount =
    engagedItems === 0 && snapshotSessions === 0
      ? 0
      : Math.max(
          1,
          Math.min(
            engagedItems,
            meaningfulInteractions + Math.min(2, Math.floor(snapshotSessions / 4))
          )
        );

  const timeSavedMinutes = Math.round(
    summariesCount * 1.25 + input.savedItems.length * 1.5 + Math.min(input.inboxCount, 4)
  );

  const xp = Math.min(
    1000,
    input.history.reduce((sum, event) => sum + EVENT_XP_WEIGHTS[event.type], 0) +
      activeInterestCount * 10
  );

  return {
    summariesCount,
    timeSavedMinutes: Math.max(summariesCount > 0 ? 5 : 0, timeSavedMinutes),
    streak: getHistoryStreak(input.history),
    xp,
    level: getDisplayLevel(xp),
    nextLevel: getNextLevel(xp),
    favoriteTopics: extractWeightedTopics(
      input.history,
      input.newsPreferences,
      input.quoteFactPreferences,
      input.focusAreas
    ),
  };
}
