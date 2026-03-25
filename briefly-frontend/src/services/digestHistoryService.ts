import { storageGetItem, storageSetItem } from './storage';
import type { Recommendation, Signal } from '../types';
import type { PersonalizedNewsSection } from './personalizedNewsService';
import type { NewsCategoryPreference } from './preferencesService';
import { fetchJson } from './http';
import { translateContentValues } from './contentTranslationService';

const DIGEST_HISTORY_KEY = 'briefly.digest.history.v1';
const RETENTION_DAYS = 30;
const FREE_LLM_MODEL = process.env.EXPO_PUBLIC_FREE_LLM_MODEL ?? 'openai-fast';
const FREE_LLM_BASE = process.env.EXPO_PUBLIC_FREE_LLM_BASE ?? 'https://text.pollinations.ai';
const RECOMMENDATION_FETCH_TIMEOUT_MS = 4500;
const RECOMMENDATION_LLM_TIMEOUT_MS = 4000;

type DigestEventType = 'snapshot' | 'open' | 'click' | 'save';

export interface DigestHistoryEvent {
  type: DigestEventType;
  section: string;
  itemId?: string;
  title?: string;
  topic?: string;
  url?: string;
  language?: string;
  createdAt: string;
}

interface DigestHistoryStore {
  byUser: Record<string, DigestHistoryEvent[]>;
}

export interface RecommendationCandidate {
  id: string;
  title: string;
  subtitle: string;
  interest: string;
  categoryId?: string;
  url?: string;
}

interface RedditListing {
  data?: {
    children?: Array<{
      data?: {
        id?: string;
        title?: string;
        selftext?: string;
        permalink?: string;
        subreddit?: string;
      };
    }>;
  };
}

function cutoffIso(): number {
  return Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
}

function normalizeEvent(raw: unknown): DigestHistoryEvent | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const item = raw as Partial<DigestHistoryEvent>;
  if (
    (item.type !== 'snapshot' && item.type !== 'open' && item.type !== 'click' && item.type !== 'save') ||
    typeof item.section !== 'string' ||
    typeof item.createdAt !== 'string'
  ) {
    return null;
  }
  const parsedDate = new Date(item.createdAt).getTime();
  if (!Number.isFinite(parsedDate)) {
    return null;
  }
  return {
    type: item.type,
    section: item.section,
    itemId: typeof item.itemId === 'string' ? item.itemId : undefined,
    title: typeof item.title === 'string' ? item.title : undefined,
    topic: typeof item.topic === 'string' ? item.topic : undefined,
    url: typeof item.url === 'string' ? item.url : undefined,
    language: typeof item.language === 'string' ? item.language : undefined,
    createdAt: item.createdAt,
  };
}

async function readStore(): Promise<DigestHistoryStore> {
  const raw = await storageGetItem(DIGEST_HISTORY_KEY);
  if (!raw) {
    return { byUser: {} };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<DigestHistoryStore>;
    const byUserRaw = parsed.byUser && typeof parsed.byUser === 'object' ? parsed.byUser : {};
    const byUser = Object.fromEntries(
      Object.entries(byUserRaw).map(([key, events]) => [
        key,
        Array.isArray(events)
          ? events
              .map((event) => normalizeEvent(event))
              .filter((event): event is DigestHistoryEvent => Boolean(event))
          : [],
      ])
    );
    return { byUser };
  } catch {
    return { byUser: {} };
  }
}

async function writeStore(store: DigestHistoryStore): Promise<void> {
  await storageSetItem(DIGEST_HISTORY_KEY, JSON.stringify(store));
}

function prune(events: DigestHistoryEvent[]): DigestHistoryEvent[] {
  const cutoff = cutoffIso();
  return events.filter((event) => new Date(event.createdAt).getTime() >= cutoff).slice(-1500);
}

export async function trackDigestEvent(
  userKey: string,
  event: Omit<DigestHistoryEvent, 'createdAt'>
): Promise<void> {
  const normalizedUserKey = userKey.trim() || 'guest';
  const store = await readStore();
  const current = store.byUser[normalizedUserKey] ?? [];
  const next = prune([
    ...current,
    {
      ...event,
      createdAt: new Date().toISOString(),
    },
  ]);
  store.byUser[normalizedUserKey] = next;
  await writeStore(store);
}

export async function getDigestHistory(userKey: string): Promise<DigestHistoryEvent[]> {
  const normalizedUserKey = userKey.trim() || 'guest';
  const store = await readStore();
  const current = prune(store.byUser[normalizedUserKey] ?? []);
  if (current.length !== (store.byUser[normalizedUserKey] ?? []).length) {
    store.byUser[normalizedUserKey] = current;
    await writeStore(store);
  }
  return current;
}

/**
 * Returns true if the event was stored with a different language than the
 * one currently active, meaning its translated title may be stale.
 */
export function isStaleTranslation(
  event: DigestHistoryEvent,
  currentLanguage: string
): boolean {
  if (!event.language) {
    // Events without language metadata are assumed potentially stale
    // when the current language is not English (legacy events were English).
    return currentLanguage !== 'en';
  }
  return event.language !== currentLanguage;
}

function extractTopTopics(history: DigestHistoryEvent[]): string[] {
  const weights = new Map<string, number>();
  history.forEach((event) => {
    const key = (event.topic || event.section || '').trim().toLowerCase();
    if (!key) return;
    const delta = event.type === 'open' ? 3 : event.type === 'click' ? 2 : event.type === 'save' ? 4 : 1;
    weights.set(key, (weights.get(key) ?? 0) + delta);
  });
  return [...weights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([topic]) => topic);
}

function heuristicRecommend(
  history: DigestHistoryEvent[],
  candidates: RecommendationCandidate[],
  fallbackRecommendations: Recommendation[],
): Recommendation[] {
  if (candidates.length === 0) {
    return fallbackRecommendations.slice(0, 3);
  }

  const topics = extractTopTopics(history);
  const scored = candidates.map((candidate) => {
    const haystack = `${candidate.title} ${candidate.subtitle} ${candidate.interest}`.toLowerCase();
    const score = topics.reduce((acc, topic) => (haystack.includes(topic) ? acc + 1 : acc), 0);
    return { candidate, score };
  });

  const selected = pickDiversifiedCandidates(
    scored.sort((a, b) => b.score - a.score).map((item) => item.candidate),
    3
  );

  return selected.map((item, index) => ({
    id: item.id,
    title: item.title,
    subtitle:
      item.subtitle ||
      (topics[index]
        ? `Suggested from your recent activity in ${topics[index]}.`
        : 'Suggested from your recent activity.'),
    interest: item.interest,
    url: item.url,
  }));
}

function parseModelRecommendations(text: string, candidates: RecommendationCandidate[]): Recommendation[] | null {
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }
  try {
    const parsed = JSON.parse(text.slice(start, end + 1)) as Array<{
      candidateId?: string;
      reason?: string;
      interest?: string;
    }>;
    const mapped: Array<Recommendation & { rank: number }> = [];
    parsed.forEach((entry, index) => {
      const candidate = candidates.find((item) => item.id === entry.candidateId);
      if (!candidate) {
        return;
      }
      mapped.push({
        id: candidate.id,
        title: candidate.title,
        subtitle:
          typeof entry.reason === 'string' && entry.reason.trim().length > 0
            ? entry.reason.trim()
            : candidate.subtitle,
        interest:
          typeof entry.interest === 'string' && entry.interest.trim().length > 0
            ? entry.interest.trim().slice(0, 24).toUpperCase()
            : candidate.interest,
        url: candidate.url,
        rank: index,
      });
    });
    if (mapped.length === 0) {
      return null;
    }
    const ranked = mapped
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 3)
      .map(({ rank: _rank, ...rest }) => rest);
    return ensureRecommendationDiversity(ranked, candidates);
  } catch {
    return null;
  }
}

function pickDiversifiedCandidates(
  orderedCandidates: RecommendationCandidate[],
  limit: number
): RecommendationCandidate[] {
  const picked: RecommendationCandidate[] = [];
  const usedCategories = new Set<string>();

  orderedCandidates.forEach((candidate) => {
    if (picked.length >= limit) {
      return;
    }
    const categoryKey = candidate.categoryId ?? candidate.interest;
    if (usedCategories.has(categoryKey)) {
      return;
    }
    usedCategories.add(categoryKey);
    picked.push(candidate);
  });

  orderedCandidates.forEach((candidate) => {
    if (picked.length >= limit) {
      return;
    }
    if (picked.some((item) => item.id === candidate.id)) {
      return;
    }
    picked.push(candidate);
  });

  return picked.slice(0, limit);
}

function ensureRecommendationDiversity(
  recommendations: Recommendation[],
  candidates: RecommendationCandidate[]
): Recommendation[] {
  if (recommendations.length <= 1) {
    return recommendations;
  }

  const candidateById = new Map(candidates.map((candidate) => [candidate.id, candidate]));
  const availableCategoryCount = new Set(
    candidates.map((candidate) => candidate.categoryId ?? candidate.interest)
  ).size;
  if (availableCategoryCount <= 1) {
    return recommendations;
  }

  const current = recommendations
    .map((recommendation) => candidateById.get(recommendation.id))
    .filter((item): item is RecommendationCandidate => Boolean(item));
  const remaining = candidates.filter(
    (candidate) => !current.some((item) => item.id === candidate.id)
  );
  const diversified = pickDiversifiedCandidates([...current, ...remaining], recommendations.length);

  if (diversified.length === recommendations.length) {
    return diversified.map((candidate) => ({
      id: candidate.id,
      title: candidate.title,
      subtitle: candidate.subtitle,
      interest: candidate.interest,
      url: candidate.url,
    }));
  }

  return recommendations;
}

async function generateWithBri(
  history: DigestHistoryEvent[],
  candidates: RecommendationCandidate[],
): Promise<Recommendation[] | null> {
  if (candidates.length === 0) {
    return null;
  }

  const prompt = [
    'You are Bri recommendation engine.',
    'Task: choose top 3 recommendations from candidate list based on user history.',
    'Prioritize clicked/opened/saved behavior over impressions.',
    'Respond STRICT JSON array only. Schema:',
    '[{"candidateId":"string","interest":"UPPERCASE_TAG","reason":"short reason <= 110 chars"}]',
    `History: ${JSON.stringify(history.slice(-120))}`,
    `Candidates: ${JSON.stringify(candidates.slice(0, 60))}`,
  ].join('\n');

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), RECOMMENDATION_LLM_TIMEOUT_MS);
    try {
      const response = await fetch(
        `${FREE_LLM_BASE}/${encodeURIComponent(prompt)}?model=${encodeURIComponent(FREE_LLM_MODEL)}`,
        { method: 'GET', headers: { Accept: 'text/plain' }, signal: controller.signal }
      );
      if (!response.ok) {
        return null;
      }
      const text = await response.text();
      return parseModelRecommendations(text, candidates);
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    return null;
  }
}

async function inferCategoriesWithBri(
  history: DigestHistoryEvent[],
  availableCategories: NewsCategoryPreference[],
): Promise<string[] | null> {
  if (availableCategories.length === 0) {
    return null;
  }
  const prompt = [
    'You are Bri category selector.',
    'Pick 3-6 category ids best matching user behavior.',
    'Use click/open/save signals strongly.',
    'Respond STRICT JSON only: {"categoryIds":["id1","id2"]}',
    `History: ${JSON.stringify(history.slice(-150))}`,
    `AvailableCategories: ${JSON.stringify(availableCategories.map((c) => ({ id: c.id, name: c.name, subtitle: c.subtitle })))}`,
  ].join('\n');

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), RECOMMENDATION_LLM_TIMEOUT_MS);
    try {
      const response = await fetch(
        `${FREE_LLM_BASE}/${encodeURIComponent(prompt)}?model=${encodeURIComponent(FREE_LLM_MODEL)}`,
        { method: 'GET', headers: { Accept: 'text/plain' }, signal: controller.signal }
      );
      if (!response.ok) {
        return null;
      }
      const text = await response.text();
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start === -1 || end === -1 || end <= start) {
        return null;
      }
      const parsed = JSON.parse(text.slice(start, end + 1)) as { categoryIds?: unknown };
      if (!Array.isArray(parsed.categoryIds)) {
        return null;
      }
      const allowed = new Set(availableCategories.map((c) => c.id));
      const picked = parsed.categoryIds
        .filter((id): id is string => typeof id === 'string' && allowed.has(id))
        .slice(0, 6);
      return picked.length > 0 ? picked : null;
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    return null;
  }
}

function inferCategoriesHeuristic(
  history: DigestHistoryEvent[],
  availableCategories: NewsCategoryPreference[],
): string[] {
  const scored = availableCategories.map((category) => {
    const keys = `${category.name} ${category.subtitle} ${category.id}`.toLowerCase().split(/\s+/);
    let score = 0;
    history.forEach((event) => {
      const haystack = `${event.section} ${event.title ?? ''} ${event.topic ?? ''}`.toLowerCase();
      const base = event.type === 'save' ? 4 : event.type === 'open' ? 3 : event.type === 'click' ? 2 : 1;
      if (keys.some((key) => key.length > 2 && haystack.includes(key))) {
        score += base;
      }
    });
    return { id: category.id, score };
  });

  const sorted = scored
    .sort((a, b) => b.score - a.score)
    .filter((item) => item.score > 0)
    .slice(0, 6)
    .map((item) => item.id);

  if (sorted.length > 0) {
    return sorted;
  }
  return [...availableCategories]
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 4)
    .map((item) => item.id);
}

async function fetchCandidatesForCategories(
  categories: NewsCategoryPreference[],
): Promise<RecommendationCandidate[]> {
  const jobs = categories.map(async (category) => {
    const subreddits = category.sourceSubreddits.slice(0, 2);
    try {
      const listings = await Promise.all(
        (subreddits.length > 0 ? subreddits : ['worldnews']).map((subreddit) =>
          fetchJson<RedditListing>(
            `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/top.json?limit=15&t=day`,
            undefined,
            RECOMMENDATION_FETCH_TIMEOUT_MS
          ).catch(() => ({ data: { children: [] } }))
        )
      );

      return listings
        .flatMap((listing) => listing.data?.children ?? [])
        .map((entry) => entry.data)
        .filter((data): data is NonNullable<typeof data> => Boolean(data?.id && data?.title))
        .slice(0, Math.max(6, category.quantity * 4))
        .map((item, index) => ({
          id: `cat:${category.id}:${item.id ?? index}`,
          title: item.title ?? 'News',
          subtitle: (item.selftext ?? 'Open to read full article.').slice(0, 120),
          interest: item.subreddit
            ? `${category.name.toUpperCase().slice(0, 16)} · ${item.subreddit.toUpperCase().slice(0, 12)}`
            : category.name.toUpperCase().slice(0, 24),
          categoryId: category.id,
          url: item.permalink ? `https://www.reddit.com${item.permalink}` : undefined,
        }));
    } catch {
      return [] as RecommendationCandidate[];
    }
  });

  const settled = await Promise.all(jobs);
  const merged = settled.flat();
  const dedup = new Map<string, RecommendationCandidate>();
  merged.forEach((item) => {
    if (!dedup.has(item.title.toLowerCase())) {
      dedup.set(item.title.toLowerCase(), item);
    }
  });
  return Array.from(dedup.values()).slice(0, 80);
}

async function translateRecommendationReasons(
  recommendations: Recommendation[],
  language?: string
): Promise<Recommendation[]> {
  if (!language || language === 'en' || recommendations.length === 0) {
    return recommendations;
  }
  const textValues = recommendations.flatMap((r) =>
    [r.title, r.subtitle].filter(Boolean)
  );
  if (textValues.length === 0) {
    return recommendations;
  }
  try {
    const translations = await translateContentValues(language, textValues);
    return recommendations.map((r) => ({
      ...r,
      title: translations[r.title] ?? r.title,
      subtitle: translations[r.subtitle] ?? r.subtitle,
    }));
  } catch {
    // Fall back to English reasons on translation failure.
    return recommendations;
  }
}

export async function generateRecommendedForUser(
  userKey: string,
  candidates: RecommendationCandidate[],
  fallbackRecommendations: Recommendation[],
  language?: string,
): Promise<Recommendation[]> {
  const history = await getDigestHistory(userKey);
  const model = await generateWithBri(history, candidates);
  if (model && model.length > 0) {
    return translateRecommendationReasons(model, language);
  }
  const heuristic = heuristicRecommend(history, candidates, fallbackRecommendations);
  return translateRecommendationReasons(heuristic, language);
}

export async function generateRecommendedForUserByCategory(
  userKey: string,
  availableCategories: NewsCategoryPreference[],
  fallbackRecommendations: Recommendation[],
  language?: string,
): Promise<Recommendation[]> {
  const activeCategories = availableCategories.filter((item) => item.quantity > 0);
  if (activeCategories.length === 0) {
    return fallbackRecommendations.slice(0, 3);
  }
  const history = await getDigestHistory(userKey);
  const inferred = (await inferCategoriesWithBri(history, activeCategories)) ??
    inferCategoriesHeuristic(history, activeCategories);
  const selectedCategories = activeCategories.filter((item) => inferred.includes(item.id));
  const candidates = await fetchCandidatesForCategories(selectedCategories);
  if (candidates.length === 0) {
    return generateRecommendedForUser(userKey, [], fallbackRecommendations, language);
  }
  const model = await generateWithBri(history, candidates);
  if (model && model.length > 0) {
    return translateRecommendationReasons(model, language);
  }
  const heuristic = heuristicRecommend(history, candidates, fallbackRecommendations);
  return translateRecommendationReasons(heuristic, language);
}

export async function recordDigestSnapshot(
  userKey: string,
  data: {
    tab: string;
    signals: Signal[];
    personalizedSections: PersonalizedNewsSection[];
    recommendations: Recommendation[];
    language?: string;
  }
): Promise<void> {
  const sectionItemCount = data.personalizedSections.reduce(
    (sum, section) => sum + section.items.length,
    0
  );
  await trackDigestEvent(userKey, {
    type: 'snapshot',
    section: `digest:${data.tab.toLowerCase()}`,
    title: `signals:${data.signals.length}, sections:${data.personalizedSections.length}, sectionItems:${sectionItemCount}, recs:${data.recommendations.length}`,
    topic: data.tab.toLowerCase(),
    language: data.language,
  });
}
