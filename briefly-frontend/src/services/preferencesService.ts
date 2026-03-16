import { mockDigestSchedule } from '../data/mockData';
import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';
import { getCurrentUserProfile } from './authService';
import { getDeviceLocales } from './deviceLocaleService';

const PREFERENCES_KEY = 'briefly.preferences.v1';
const GUEST_PREFERENCES_KEY = `${PREFERENCES_KEY}:guest`;
const preferenceListeners = new Set<(preferences: UserPreferences) => void>();

export type TemperatureUnit = 'F' | 'C';
export type AppTheme = 'system' | 'light' | 'dark';

export interface CommuteRoute {
  origin: string;
  destination: string;
}

export interface NewsCategoryPreference {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  image: string;
  quantity: number;
  max: number;
  sourceSubreddits: string[];
}

export interface FocusAreaSelections {
  selectedAreaIds: string[];
  selectedSubcategoryIds: string[];
}

export interface QuoteFactPreferences {
  quoteCategories: string[];
  factCategories: string[];
  quotesPerDay: number;
  factsPerDay: number;
}

export interface SocialPulsePreferences {
  twitterCount: number;
  linkedinCount: number;
}

export interface UtilitySocialPreferences {
  dailyJobTips: boolean;
  linkedInNewsletter: boolean;
  calendarSummaries: boolean;
  taskAggregator: boolean;
}

export interface WidgetLayoutPreferences {
  morningBriefing: boolean;
  dailyPulse: boolean;
  threeThings: boolean;
  personalizedNews: boolean;
  emailDigest: boolean;
  upcomingTasks: boolean;
  unreadMessages: boolean;
  socialPulse: boolean;
  financeOverview: boolean;
  knowledgeLearning: boolean;
  careerProductivity: boolean;
  recommendations: boolean;
  quoteOfDay: boolean;
  dailyFact: boolean;
}

export type WidgetPreferenceKey = keyof WidgetLayoutPreferences;

export interface DigestScheduleItem {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  time: string;
  enabled: boolean;
}

export interface UserPreferences {
  temperatureUnit: TemperatureUnit;
  weatherLocations: string[];
  weatherLocationsConfigured?: boolean;
  commuteRoute: CommuteRoute | null;
  newsCategoryPreferences: NewsCategoryPreference[];
  focusAreaSelections: FocusAreaSelections;
  selectedPortfolioSymbols: string[];
  digestSchedule: DigestScheduleItem[];
  quoteFactPreferences: QuoteFactPreferences;
  socialPulsePreferences: SocialPulsePreferences;
  utilitySocialPreferences: UtilitySocialPreferences;
  widgetLayout: WidgetLayoutPreferences;
  widgetOrder: WidgetPreferenceKey[];
  appTheme: AppTheme;
  language?: string;
}

const DEFAULT_WIDGET_ORDER: WidgetPreferenceKey[] = [
  'dailyPulse',
  'morningBriefing',
  'threeThings',
  'personalizedNews',
  'quoteOfDay',
  'dailyFact',
  'upcomingTasks',
  'emailDigest',
  'unreadMessages',
  'socialPulse',
  'financeOverview',
  'knowledgeLearning',
  'careerProductivity',
  'recommendations',
];

const DEFAULT_CAPITAL_BY_REGION: Record<string, string> = {
  AR: 'Buenos Aires',
  AT: 'Vienna',
  AU: 'Canberra',
  BE: 'Brussels',
  BR: 'Brasilia',
  CA: 'Ottawa',
  CH: 'Bern',
  CN: 'Beijing',
  CZ: 'Prague',
  DE: 'Berlin',
  DK: 'Copenhagen',
  EG: 'Cairo',
  ES: 'Madrid',
  FI: 'Helsinki',
  FR: 'Paris',
  GB: 'London',
  GR: 'Athens',
  HR: 'Zagreb',
  HU: 'Budapest',
  ID: 'Jakarta',
  IE: 'Dublin',
  IN: 'New Delhi',
  IT: 'Rome',
  JP: 'Tokyo',
  KR: 'Seoul',
  MX: 'Mexico City',
  NL: 'Amsterdam',
  NO: 'Oslo',
  NZ: 'Wellington',
  PL: 'Warsaw',
  PT: 'Lisbon',
  RO: 'Bucharest',
  RS: 'Belgrade',
  RU: 'Moscow',
  SE: 'Stockholm',
  SG: 'Singapore',
  SI: 'Ljubljana',
  SK: 'Bratislava',
  TH: 'Bangkok',
  TR: 'Ankara',
  UA: 'Kyiv',
  US: 'Washington, DC',
  ZA: 'Pretoria',
};

const DEFAULT_NEWS_CATEGORY_PREFERENCES: NewsCategoryPreference[] = [
  {
    id: 'geopolitics',
    name: 'Geopolitics',
    subtitle: 'Diplomacy, policy, and regional shifts',
    icon: 'globe-outline',
    image: 'https://images.unsplash.com/photo-1521292270410-a8c4d716d518?w=200&h=200&fit=crop',
    quantity: 3,
    max: 5,
    sourceSubreddits: ['geopolitics', 'worldnews'],
  },
  {
    id: 'technology',
    name: 'Technology',
    subtitle: 'AI, engineering, and product innovation',
    icon: 'hardware-chip-outline',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=200&h=200&fit=crop',
    quantity: 2,
    max: 5,
    sourceSubreddits: ['technology'],
  },
  {
    id: 'science',
    name: 'Science',
    subtitle: 'Research breakthroughs and discoveries',
    icon: 'flask-outline',
    image: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=200&h=200&fit=crop',
    quantity: 1,
    max: 5,
    sourceSubreddits: ['science'],
  },
  {
    id: 'stoicism',
    name: 'Stoicism',
    subtitle: 'Classical wisdom and modern practice',
    icon: 'book-outline',
    image: 'https://images.unsplash.com/photo-1583500178450-e59a4309b539?w=200&h=200&fit=crop',
    quantity: 0,
    max: 5,
    sourceSubreddits: ['Stoicism', 'philosophy'],
  },
  {
    id: 'finance',
    name: 'Finance',
    subtitle: 'Markets, macro, and investing',
    icon: 'cash-outline',
    image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=200&h=200&fit=crop',
    quantity: 0,
    max: 5,
    sourceSubreddits: ['investing', 'stocks'],
  },
  {
    id: 'health',
    name: 'Health',
    subtitle: 'Medicine, wellness, and longevity',
    icon: 'medkit-outline',
    image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=200&h=200&fit=crop',
    quantity: 0,
    max: 5,
    sourceSubreddits: ['medicine', 'Health'],
  },
  {
    id: 'climate',
    name: 'Climate',
    subtitle: 'Energy transition and climate systems',
    icon: 'leaf-outline',
    image: 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=200&h=200&fit=crop',
    quantity: 0,
    max: 5,
    sourceSubreddits: ['climate', 'energy'],
  },
  {
    id: 'business',
    name: 'Business',
    subtitle: 'Companies, policy, and strategy',
    icon: 'briefcase-outline',
    image: 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?w=200&h=200&fit=crop',
    quantity: 0,
    max: 5,
    sourceSubreddits: ['business', 'economics'],
  },
  {
    id: 'culture',
    name: 'Culture',
    subtitle: 'Books, media, and society',
    icon: 'library-outline',
    image: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=200&h=200&fit=crop',
    quantity: 0,
    max: 5,
    sourceSubreddits: ['books', 'television'],
  },
];

const DEFAULT_PREFERENCES: UserPreferences = {
  temperatureUnit: 'C',
  weatherLocations: [],
  weatherLocationsConfigured: false,
  commuteRoute: null,
  newsCategoryPreferences: DEFAULT_NEWS_CATEGORY_PREFERENCES.map((item) => ({ ...item })),
  focusAreaSelections: {
    selectedAreaIds: [],
    selectedSubcategoryIds: [],
  },
  selectedPortfolioSymbols: [],
  digestSchedule: mockDigestSchedule.map((item) => ({ ...item })),
  quoteFactPreferences: {
    quoteCategories: [],
    factCategories: [],
    quotesPerDay: 1,
    factsPerDay: 1,
  },
  socialPulsePreferences: {
    twitterCount: 1,
    linkedinCount: 1,
  },
  utilitySocialPreferences: {
    dailyJobTips: true,
    linkedInNewsletter: false,
    calendarSummaries: true,
    taskAggregator: true,
  },
  widgetLayout: {
    morningBriefing: true,
    dailyPulse: true,
    threeThings: true,
    personalizedNews: true,
    emailDigest: true,
    upcomingTasks: true,
    unreadMessages: true,
    socialPulse: true,
    financeOverview: true,
    knowledgeLearning: true,
    careerProductivity: true,
    recommendations: true,
    quoteOfDay: true,
    dailyFact: true,
  },
  widgetOrder: [...DEFAULT_WIDGET_ORDER],
  appTheme: 'system',
};

function normalizeLocations(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [...DEFAULT_PREFERENCES.weatherLocations];
  }
  const unique = raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .filter((item, index, list) => list.indexOf(item) === index)
    .slice(0, 5);

  return unique;
}

function isLegacyDefaultWeatherLocations(locations: string[]): boolean {
  if (locations.length !== 2) {
    return false;
  }

  return (
    locations[0]?.trim().toLowerCase() === 'ljubljana' &&
    locations[1]?.trim().toLowerCase() === 'london'
  );
}

function normalizeSymbols(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [...DEFAULT_PREFERENCES.selectedPortfolioSymbols];
  }
  const unique = raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().toUpperCase())
    .filter((item) => item.length > 0)
    .filter((item, index, list) => list.indexOf(item) === index)
    .slice(0, 20);

  return unique;
}

function normalizeSchedule(raw: unknown): DigestScheduleItem[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_PREFERENCES.digestSchedule.map((item) => ({ ...item }));
  }

  const normalized = raw
    .map((item): DigestScheduleItem | null => {
      if (!item || typeof item !== 'object') {
        return null;
      }
      const candidate = item as Partial<DigestScheduleItem>;
      if (
        typeof candidate.id !== 'string' ||
        typeof candidate.name !== 'string' ||
        typeof candidate.subtitle !== 'string' ||
        typeof candidate.icon !== 'string' ||
        typeof candidate.time !== 'string'
      ) {
        return null;
      }
      return {
        id: candidate.id,
        name: candidate.name,
        subtitle: candidate.subtitle,
        icon: candidate.icon,
        time: candidate.time,
        enabled: Boolean(candidate.enabled),
      };
    })
    .filter((item): item is DigestScheduleItem => Boolean(item));

  return normalized.length > 0
    ? normalized
    : DEFAULT_PREFERENCES.digestSchedule.map((item) => ({ ...item }));
}

function normalizeTemperatureUnit(raw: unknown): TemperatureUnit {
  return raw === 'F' ? 'F' : 'C';
}

function normalizeIdArray(raw: unknown, maxCount: number): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .filter((item, index, list) => list.indexOf(item) === index)
    .slice(0, maxCount);
}

function normalizeFocusAreaSelections(raw: unknown): FocusAreaSelections {
  if (!raw || typeof raw !== 'object') {
    return {
      selectedAreaIds: [],
      selectedSubcategoryIds: [],
    };
  }
  const candidate = raw as Partial<FocusAreaSelections>;
  return {
    selectedAreaIds: normalizeIdArray(candidate.selectedAreaIds, 20),
    selectedSubcategoryIds: normalizeIdArray(candidate.selectedSubcategoryIds, 40),
  };
}

function normalizeQuoteFactPreferences(raw: unknown): QuoteFactPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFERENCES.quoteFactPreferences };
  }
  const candidate = raw as Partial<QuoteFactPreferences>;
  const normalizeCategories = (value: unknown): string[] =>
    Array.isArray(value)
      ? value
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0)
          .filter((item, index, list) => list.indexOf(item) === index)
          .slice(0, 8)
      : [];
  const quotesPerDay = Number(candidate.quotesPerDay);
  const factsPerDay = Number(candidate.factsPerDay);
  return {
    quoteCategories: normalizeCategories(candidate.quoteCategories),
    factCategories: normalizeCategories(candidate.factCategories),
    quotesPerDay: Number.isFinite(quotesPerDay) ? Math.max(0, Math.min(10, Math.round(quotesPerDay))) : 1,
    factsPerDay: Number.isFinite(factsPerDay) ? Math.max(0, Math.min(10, Math.round(factsPerDay))) : 1,
  };
}

function normalizeSocialPulsePreferences(raw: unknown): SocialPulsePreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFERENCES.socialPulsePreferences };
  }

  const candidate = raw as Partial<SocialPulsePreferences>;
  const twitterCount = Number(candidate.twitterCount);
  const linkedinCount = Number(candidate.linkedinCount);

  return {
    twitterCount: Number.isFinite(twitterCount)
      ? Math.max(0, Math.min(5, Math.round(twitterCount)))
      : DEFAULT_PREFERENCES.socialPulsePreferences.twitterCount,
    linkedinCount: Number.isFinite(linkedinCount)
      ? Math.max(0, Math.min(5, Math.round(linkedinCount)))
      : DEFAULT_PREFERENCES.socialPulsePreferences.linkedinCount,
  };
}

function normalizeUtilitySocialPreferences(raw: unknown): UtilitySocialPreferences {
  const defaults = DEFAULT_PREFERENCES.utilitySocialPreferences;
  if (!raw || typeof raw !== 'object') {
    return { ...defaults };
  }
  const candidate = raw as Partial<UtilitySocialPreferences>;
  return {
    dailyJobTips: typeof candidate.dailyJobTips === 'boolean' ? candidate.dailyJobTips : defaults.dailyJobTips,
    linkedInNewsletter: typeof candidate.linkedInNewsletter === 'boolean' ? candidate.linkedInNewsletter : defaults.linkedInNewsletter,
    calendarSummaries: typeof candidate.calendarSummaries === 'boolean' ? candidate.calendarSummaries : defaults.calendarSummaries,
    taskAggregator: typeof candidate.taskAggregator === 'boolean' ? candidate.taskAggregator : defaults.taskAggregator,
  };
}

function normalizeWidgetLayoutPreferences(raw: unknown): WidgetLayoutPreferences {
  const defaults = DEFAULT_PREFERENCES.widgetLayout;
  if (!raw || typeof raw !== 'object') {
    return { ...defaults };
  }
  const candidate = raw as Partial<WidgetLayoutPreferences>;
  return {
    morningBriefing:
      typeof candidate.morningBriefing === 'boolean'
        ? candidate.morningBriefing
        : defaults.morningBriefing,
    dailyPulse:
      typeof candidate.dailyPulse === 'boolean'
        ? candidate.dailyPulse
        : defaults.dailyPulse,
    threeThings:
      typeof candidate.threeThings === 'boolean'
        ? candidate.threeThings
        : defaults.threeThings,
    personalizedNews:
      typeof candidate.personalizedNews === 'boolean'
        ? candidate.personalizedNews
        : defaults.personalizedNews,
    emailDigest:
      typeof candidate.emailDigest === 'boolean'
        ? candidate.emailDigest
        : defaults.emailDigest,
    upcomingTasks:
      typeof candidate.upcomingTasks === 'boolean'
        ? candidate.upcomingTasks
        : defaults.upcomingTasks,
    unreadMessages:
      typeof candidate.unreadMessages === 'boolean'
        ? candidate.unreadMessages
        : defaults.unreadMessages,
    socialPulse:
      typeof candidate.socialPulse === 'boolean'
        ? candidate.socialPulse
        : defaults.socialPulse,
    financeOverview:
      typeof candidate.financeOverview === 'boolean'
        ? candidate.financeOverview
        : defaults.financeOverview,
    knowledgeLearning:
      typeof candidate.knowledgeLearning === 'boolean'
        ? candidate.knowledgeLearning
        : defaults.knowledgeLearning,
    careerProductivity:
      typeof candidate.careerProductivity === 'boolean'
        ? candidate.careerProductivity
        : defaults.careerProductivity,
    recommendations:
      typeof candidate.recommendations === 'boolean'
        ? candidate.recommendations
        : defaults.recommendations,
    quoteOfDay:
      typeof candidate.quoteOfDay === 'boolean'
        ? candidate.quoteOfDay
        : defaults.quoteOfDay,
    dailyFact:
      typeof candidate.dailyFact === 'boolean'
        ? candidate.dailyFact
        : defaults.dailyFact,
  };
}

function normalizeWidgetOrder(raw: unknown): WidgetPreferenceKey[] {
  const allowed = new Set<WidgetPreferenceKey>(DEFAULT_WIDGET_ORDER);
  const normalized = Array.isArray(raw)
    ? raw.filter((item): item is WidgetPreferenceKey => typeof item === 'string' && allowed.has(item as WidgetPreferenceKey))
    : [];

  const unique = normalized.filter((item, index) => normalized.indexOf(item) === index);
  const missing = DEFAULT_WIDGET_ORDER.filter((item) => !unique.includes(item));
  return [...unique, ...missing];
}

function normalizeLanguage(raw: unknown): string | undefined {
  if (typeof raw !== 'string') {
    return undefined;
  }
  const normalized = raw.trim().toLowerCase().split(/[-_]/)[0];
  return normalized || undefined;
}

function getDeviceCapitalCity(): string | null {
  const regionCode = getDeviceLocales()[0]?.regionCode?.trim().toUpperCase();
  if (!regionCode) {
    return null;
  }
  return DEFAULT_CAPITAL_BY_REGION[regionCode] ?? null;
}

function normalizeAppTheme(raw: unknown): AppTheme {
  return raw === 'dark' || raw === 'light' ? raw : 'system';
}

function normalizeNewsCategoryPreferences(raw: unknown): NewsCategoryPreference[] {
  const defaults = DEFAULT_NEWS_CATEGORY_PREFERENCES.map((item) => ({ ...item }));
  if (!Array.isArray(raw)) {
    return defaults;
  }

  const parsed = new Map<string, number>();
  raw.forEach((entry) => {
    if (!entry || typeof entry !== 'object') {
      return;
    }
    const candidate = entry as Partial<NewsCategoryPreference>;
    if (typeof candidate.id !== 'string') {
      return;
    }
    const matchingDefault = DEFAULT_NEWS_CATEGORY_PREFERENCES.find((item) => item.id === candidate.id);
    if (!matchingDefault) {
      return;
    }
    const rawQuantity = Number(candidate.quantity);
    if (Number.isNaN(rawQuantity)) {
      return;
    }
    parsed.set(
      matchingDefault.id,
      Math.max(0, Math.min(matchingDefault.max, Math.round(rawQuantity)))
    );
  });

  return defaults.map((item) => ({
    ...item,
    quantity: parsed.has(item.id) ? (parsed.get(item.id) as number) : item.quantity,
  }));
}

function normalizeCommuteRoute(raw: unknown): CommuteRoute | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const candidate = raw as Partial<CommuteRoute>;
  const origin = typeof candidate.origin === 'string' ? candidate.origin.trim() : '';
  const destination = typeof candidate.destination === 'string' ? candidate.destination.trim() : '';
  if (!origin || !destination) {
    return null;
  }
  return {
    origin,
    destination,
  };
}

function normalizePreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFERENCES };
  }

  const parsed = raw as Partial<UserPreferences>;
  const normalizedWeatherLocations = normalizeLocations(parsed.weatherLocations);
  const weatherLocationsConfigured =
    typeof parsed.weatherLocationsConfigured === 'boolean'
      ? parsed.weatherLocationsConfigured
      : false;
  const weatherLocations =
    !weatherLocationsConfigured && isLegacyDefaultWeatherLocations(normalizedWeatherLocations)
      ? []
      : normalizedWeatherLocations;

  return {
    temperatureUnit: normalizeTemperatureUnit(parsed.temperatureUnit),
    weatherLocations,
    weatherLocationsConfigured,
    commuteRoute: normalizeCommuteRoute(parsed.commuteRoute),
    newsCategoryPreferences: normalizeNewsCategoryPreferences(parsed.newsCategoryPreferences),
    focusAreaSelections: normalizeFocusAreaSelections(parsed.focusAreaSelections),
    selectedPortfolioSymbols: normalizeSymbols(parsed.selectedPortfolioSymbols),
    digestSchedule: normalizeSchedule(parsed.digestSchedule),
    quoteFactPreferences: normalizeQuoteFactPreferences(parsed.quoteFactPreferences),
    socialPulsePreferences: normalizeSocialPulsePreferences(parsed.socialPulsePreferences),
    utilitySocialPreferences: normalizeUtilitySocialPreferences(parsed.utilitySocialPreferences),
    widgetLayout: normalizeWidgetLayoutPreferences(parsed.widgetLayout),
    widgetOrder: normalizeWidgetOrder(parsed.widgetOrder),
    appTheme: normalizeAppTheme(parsed.appTheme),
    language: normalizeLanguage(parsed.language),
  };
}

async function writePreferences(preferences: UserPreferences): Promise<void> {
  const key = await resolvePreferencesStorageKey();
  await storageSetItem(key, JSON.stringify(preferences));
}

function getScopedPreferencesKey(scope: string): string {
  return `${PREFERENCES_KEY}:${scope}`;
}

async function resolvePreferencesStorageKey(): Promise<string> {
  const currentUser = await getCurrentUserProfile().catch(() => null);
  const scopeId = currentUser?.email?.trim().toLowerCase() || currentUser?.id?.trim();
  if (!scopeId) {
    return GUEST_PREFERENCES_KEY;
  }
  return getScopedPreferencesKey(`user:${scopeId}`);
}

function notifyPreferenceListeners(preferences: UserPreferences): void {
  preferenceListeners.forEach((listener) => {
    try {
      listener(preferences);
    } catch {
      // Keep storage writes resilient even if a subscriber throws.
    }
  });
}

export async function getUserPreferences(): Promise<UserPreferences> {
  const scopedKey = await resolvePreferencesStorageKey();
  const raw = await storageGetItem(scopedKey);
  if (!raw) {
    if (scopedKey === GUEST_PREFERENCES_KEY) {
      const legacyRaw = await storageGetItem(PREFERENCES_KEY);
      if (legacyRaw) {
        try {
          const normalized = normalizePreferences(JSON.parse(legacyRaw));
          await storageSetItem(scopedKey, JSON.stringify(normalized));
          return normalized;
        } catch {
          // Fall through to defaults.
        }
      }
    }

    await storageSetItem(scopedKey, JSON.stringify(DEFAULT_PREFERENCES));
    return { ...DEFAULT_PREFERENCES };
  }

  try {
    const normalized = normalizePreferences(JSON.parse(raw));
    await storageSetItem(scopedKey, JSON.stringify(normalized));
    return normalized;
  } catch {
    await storageSetItem(scopedKey, JSON.stringify(DEFAULT_PREFERENCES));
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function updateUserPreferences(
  patch: Partial<UserPreferences>
): Promise<UserPreferences> {
  const current = await getUserPreferences();
  const next = normalizePreferences({
    ...current,
    ...patch,
  });
  await writePreferences(next);
  notifyPreferenceListeners(next);
  return next;
}

export function subscribeToPreferenceChanges(
  listener: (preferences: UserPreferences) => void
): () => void {
  preferenceListeners.add(listener);
  return () => {
    preferenceListeners.delete(listener);
  };
}

export async function getTemperatureUnit(): Promise<TemperatureUnit> {
  const preferences = await getUserPreferences();
  return preferences.temperatureUnit;
}

export async function setTemperatureUnit(unit: TemperatureUnit): Promise<UserPreferences> {
  return updateUserPreferences({ temperatureUnit: unit });
}

export async function getWeatherLocations(): Promise<string[]> {
  const preferences = await getUserPreferences();
  return preferences.weatherLocations;
}

export async function ensureWeatherLocationsInitialized(): Promise<string[]> {
  const preferences = await getUserPreferences();
  const capitalCity = getDeviceCapitalCity();

  if (
    preferences.weatherLocationsConfigured &&
    preferences.weatherLocations.length === 1 &&
    preferences.weatherLocations[0] === 'Ljubljana' &&
    capitalCity &&
    capitalCity !== 'Ljubljana'
  ) {
    const migrated = normalizePreferences({
      ...preferences,
      weatherLocations: [capitalCity],
      weatherLocationsConfigured: true,
    });
    await writePreferences(migrated);
    notifyPreferenceListeners(migrated);
    return migrated.weatherLocations;
  }

  if (preferences.weatherLocations.length > 0 || preferences.weatherLocationsConfigured) {
    return preferences.weatherLocations;
  }

  if (!capitalCity) {
    return preferences.weatherLocations;
  }

  const next = normalizePreferences({
    ...preferences,
    weatherLocations: [capitalCity],
    weatherLocationsConfigured: true,
  });
  await writePreferences(next);
  notifyPreferenceListeners(next);
  return next.weatherLocations;
}

export async function setWeatherLocations(locations: string[]): Promise<UserPreferences> {
  return updateUserPreferences({
    weatherLocations: locations,
    weatherLocationsConfigured: true,
  });
}

export async function getCommuteRoute(): Promise<CommuteRoute | null> {
  const preferences = await getUserPreferences();
  return preferences.commuteRoute;
}

export async function setCommuteRoute(route: CommuteRoute | null): Promise<UserPreferences> {
  return updateUserPreferences({ commuteRoute: normalizeCommuteRoute(route) });
}

export async function clearCommuteRoute(): Promise<UserPreferences> {
  return updateUserPreferences({ commuteRoute: null });
}

export async function getNewsCategoryPreferences(): Promise<NewsCategoryPreference[]> {
  const preferences = await getUserPreferences();
  return preferences.newsCategoryPreferences;
}

export async function setNewsCategoryPreferences(
  categories: NewsCategoryPreference[]
): Promise<UserPreferences> {
  return updateUserPreferences({ newsCategoryPreferences: categories });
}

export async function getFocusAreaSelections(): Promise<FocusAreaSelections> {
  const preferences = await getUserPreferences();
  return preferences.focusAreaSelections;
}

export async function setFocusAreaSelections(
  selections: FocusAreaSelections
): Promise<UserPreferences> {
  return updateUserPreferences({ focusAreaSelections: selections });
}

export async function getSelectedPortfolioSymbols(): Promise<string[]> {
  const preferences = await getUserPreferences();
  return preferences.selectedPortfolioSymbols;
}

export async function setSelectedPortfolioSymbols(symbols: string[]): Promise<UserPreferences> {
  return updateUserPreferences({ selectedPortfolioSymbols: symbols });
}

export async function getDigestSchedule(): Promise<DigestScheduleItem[]> {
  const preferences = await getUserPreferences();
  return preferences.digestSchedule;
}

export async function setDigestSchedule(
  schedule: DigestScheduleItem[]
): Promise<UserPreferences> {
  return updateUserPreferences({ digestSchedule: schedule });
}

export async function getQuoteFactPreferences(): Promise<QuoteFactPreferences> {
  const preferences = await getUserPreferences();
  return preferences.quoteFactPreferences;
}

export async function setQuoteFactPreferences(
  value: QuoteFactPreferences
): Promise<UserPreferences> {
  return updateUserPreferences({ quoteFactPreferences: normalizeQuoteFactPreferences(value) });
}

export async function getSocialPulsePreferences(): Promise<SocialPulsePreferences> {
  const preferences = await getUserPreferences();
  return preferences.socialPulsePreferences;
}

export async function setSocialPulsePreferences(
  value: SocialPulsePreferences
): Promise<UserPreferences> {
  return updateUserPreferences({
    socialPulsePreferences: normalizeSocialPulsePreferences(value),
  });
}

export async function getUtilitySocialPreferences(): Promise<UtilitySocialPreferences> {
  const preferences = await getUserPreferences();
  return preferences.utilitySocialPreferences;
}

export async function setUtilitySocialPreferences(
  value: UtilitySocialPreferences
): Promise<UserPreferences> {
  return updateUserPreferences({
    utilitySocialPreferences: normalizeUtilitySocialPreferences(value),
  });
}

export async function getWidgetLayoutPreferences(): Promise<WidgetLayoutPreferences> {
  const preferences = await getUserPreferences();
  return preferences.widgetLayout;
}

export async function setWidgetLayoutPreferences(
  value: WidgetLayoutPreferences
): Promise<UserPreferences> {
  return updateUserPreferences({ widgetLayout: normalizeWidgetLayoutPreferences(value) });
}

export async function getWidgetOrderPreferences(): Promise<WidgetPreferenceKey[]> {
  const preferences = await getUserPreferences();
  return preferences.widgetOrder;
}

export async function setWidgetOrderPreferences(
  value: WidgetPreferenceKey[]
): Promise<UserPreferences> {
  return updateUserPreferences({ widgetOrder: normalizeWidgetOrder(value) });
}

export async function getAppTheme(): Promise<AppTheme> {
  const preferences = await getUserPreferences();
  return preferences.appTheme;
}

export async function setAppTheme(theme: AppTheme): Promise<UserPreferences> {
  return updateUserPreferences({ appTheme: normalizeAppTheme(theme) });
}

export function buildDigestScheduleSummary(schedule: DigestScheduleItem[]): string {
  const enabled = schedule.filter((item) => item.enabled);
  if (enabled.length === 0) {
    return 'Digest updates are paused';
  }
  if (enabled.length === 1) {
    return `Updates daily at ${enabled[0].time}`;
  }

  const now = new Date();
  const nextRun = enabled
    .map((item) => {
      const match = item.time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (!match) {
        return null;
      }

      let hour = Number(match[1]);
      const minute = Number(match[2]);
      const meridiem = match[3].toUpperCase();
      if (meridiem === 'PM' && hour < 12) {
        hour += 12;
      }
      if (meridiem === 'AM' && hour === 12) {
        hour = 0;
      }

      const nextDate = new Date(now);
      nextDate.setHours(hour, minute, 0, 0);
      if (nextDate.getTime() <= now.getTime()) {
        nextDate.setDate(nextDate.getDate() + 1);
      }

      return {
        scheduledAt: nextDate.getTime(),
        time: item.time,
        date: nextDate,
      };
    })
    .filter((item): item is { scheduledAt: number; time: string; date: Date } => Boolean(item))
    .sort((a, b) => a.scheduledAt - b.scheduledAt)[0];

  if (!nextRun) {
    return `Updates ${enabled.length} times daily • next at ${enabled[0].time}`;
  }

  const isToday = nextRun.date.toDateString() === now.toDateString();
  const nextLabel = isToday
    ? nextRun.time
    : `${nextRun.date.toLocaleDateString(undefined, { weekday: 'short' })} ${nextRun.time}`;
  return `Updates ${enabled.length} times daily • next at ${nextLabel}`;
}

export async function getLanguage(): Promise<string | null> {
  const preferences = await getUserPreferences();
  return preferences.language ?? null;
}

export async function setLanguage(lang: string): Promise<UserPreferences> {
  return updateUserPreferences({ language: normalizeLanguage(lang) });
}

export async function clearUserPreferencesForTests(): Promise<void> {
  await storageRemoveItem(PREFERENCES_KEY);
  await storageRemoveItem(GUEST_PREFERENCES_KEY);
  const scopedKey = await resolvePreferencesStorageKey().catch(() => null);
  if (scopedKey) {
    await storageRemoveItem(scopedKey);
  }
}
