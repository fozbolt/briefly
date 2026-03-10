import { mockDigestSchedule } from '../data/mockData';
import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';

const PREFERENCES_KEY = 'briefly.preferences.v1';

export type TemperatureUnit = 'F' | 'C';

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
  selectedPortfolioSymbols: string[];
  digestSchedule: DigestScheduleItem[];
}

const DEFAULT_PREFERENCES: UserPreferences = {
  temperatureUnit: 'F',
  weatherLocations: ['Ljubljana', 'London'],
  selectedPortfolioSymbols: ['BTC-USD'],
  digestSchedule: mockDigestSchedule.map((item) => ({ ...item })),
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

  return unique.length > 0 ? unique : [...DEFAULT_PREFERENCES.weatherLocations];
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

  return unique.length > 0 ? unique : [...DEFAULT_PREFERENCES.selectedPortfolioSymbols];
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
  return raw === 'C' ? 'C' : 'F';
}

function normalizePreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PREFERENCES };
  }

  const parsed = raw as Partial<UserPreferences>;
  return {
    temperatureUnit: normalizeTemperatureUnit(parsed.temperatureUnit),
    weatherLocations: normalizeLocations(parsed.weatherLocations),
    selectedPortfolioSymbols: normalizeSymbols(parsed.selectedPortfolioSymbols),
    digestSchedule: normalizeSchedule(parsed.digestSchedule),
  };
}

async function writePreferences(preferences: UserPreferences): Promise<void> {
  await storageSetItem(PREFERENCES_KEY, JSON.stringify(preferences));
}

export async function getUserPreferences(): Promise<UserPreferences> {
  const raw = await storageGetItem(PREFERENCES_KEY);
  if (!raw) {
    await writePreferences(DEFAULT_PREFERENCES);
    return { ...DEFAULT_PREFERENCES };
  }

  try {
    const normalized = normalizePreferences(JSON.parse(raw));
    await writePreferences(normalized);
    return normalized;
  } catch {
    await writePreferences(DEFAULT_PREFERENCES);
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
  return next;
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

export async function setWeatherLocations(locations: string[]): Promise<UserPreferences> {
  return updateUserPreferences({ weatherLocations: locations });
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

export function buildDigestScheduleSummary(schedule: DigestScheduleItem[]): string {
  const enabled = schedule.filter((item) => item.enabled);
  if (enabled.length === 0) {
    return 'Digest updates are paused';
  }
  if (enabled.length === 1) {
    return `Updates daily at ${enabled[0].time}`;
  }
  return `Updates ${enabled.length} times daily • next at ${enabled[0].time}`;
}

export async function clearUserPreferencesForTests(): Promise<void> {
  await storageRemoveItem(PREFERENCES_KEY);
}
