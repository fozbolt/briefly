import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildDigestScheduleSummary,
  clearCommuteRoute,
  clearUserPreferencesForTests,
  getFocusAreaSelections,
  getLanguage,
  getNewsCategoryPreferences,
  getAppTheme,
  getWidgetLayoutPreferences,
  getCommuteRoute,
  getTemperatureUnit,
  getWeatherLocations,
  setFocusAreaSelections,
  setLanguage,
  setNewsCategoryPreferences,
  setAppTheme,
  setWidgetLayoutPreferences,
  setCommuteRoute,
  setTemperatureUnit,
  setWeatherLocations,
} from './preferencesService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from './storage';

function createMemoryAdapter() {
  const map = new Map<string, string>();
  return {
    getItem: async (key: string) => map.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: async (key: string) => {
      map.delete(key);
    },
  };
}

describe('preferencesService', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-11T10:15:00+01:00'));
    setStorageAdapterForTests(createMemoryAdapter());
    await clearUserPreferencesForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetStorageAdapterForTests();
  });

  it('persists and reads weather temperature unit', async () => {
    expect(await getTemperatureUnit()).toBe('C');

    await setTemperatureUnit('F');
    expect(await getTemperatureUnit()).toBe('F');
  });

  it('starts with no weather locations by default', async () => {
    expect(await getWeatherLocations()).toEqual([]);
  });

  it('clears the old built-in Ljubljana/London weather pair during migration', async () => {
    const legacyAdapter = createMemoryAdapter();
    setStorageAdapterForTests(legacyAdapter);
    await legacyAdapter.setItem(
      'briefly.preferences.v1',
      JSON.stringify({
        temperatureUnit: 'C',
        weatherLocations: ['Ljubljana', 'London'],
        commuteRoute: null,
        newsCategoryPreferences: [],
        focusAreaSelections: { selectedAreaIds: [], selectedSubcategoryIds: [] },
        selectedPortfolioSymbols: [],
        digestSchedule: [],
        quoteFactPreferences: {
          quoteCategories: [],
          factCategories: [],
          quotesPerDay: 1,
          factsPerDay: 1,
        },
        widgetLayout: {},
        widgetOrder: [],
        appTheme: 'system',
      })
    );

    expect(await getWeatherLocations()).toEqual([]);
  });

  it('normalizes weather locations and enforces max 5 unique entries', async () => {
    await setWeatherLocations([
      'Ljubljana',
      'London',
      'Tokyo',
      'Tokyo',
      'Berlin',
      'Paris',
      'Sydney',
    ]);

    const locations = await getWeatherLocations();
    expect(locations).toEqual(['Ljubljana', 'London', 'Tokyo', 'Berlin', 'Paris']);
  });

  it('persists and clears commute route preferences', async () => {
    expect(await getCommuteRoute()).toBeNull();

    await setCommuteRoute({
      origin: '  Ljubljana  ',
      destination: 'Munich  ',
    });
    expect(await getCommuteRoute()).toEqual({
      origin: 'Ljubljana',
      destination: 'Munich',
    });

    await clearCommuteRoute();
    expect(await getCommuteRoute()).toBeNull();
  });

  it('normalizes and persists news category quantities', async () => {
    const defaults = await getNewsCategoryPreferences();
    expect(defaults[0]?.id).toBe('geopolitics');
    expect(defaults[0]?.quantity).toBeGreaterThan(0);

    await setNewsCategoryPreferences([
      { ...defaults[0], quantity: 9 },
      { ...defaults[1], quantity: 2 },
    ] as any);

    const stored = await getNewsCategoryPreferences();
    const geopolitics = stored.find((item) => item.id === 'geopolitics');
    const technology = stored.find((item) => item.id === 'technology');
    expect(geopolitics?.quantity).toBe(5);
    expect(technology?.quantity).toBe(2);
  });

  it('persists selected focus areas and subcategories', async () => {
    expect(await getFocusAreaSelections()).toEqual({
      selectedAreaIds: [],
      selectedSubcategoryIds: [],
    });

    await setFocusAreaSelections({
      selectedAreaIds: ['books', 'micro-learning'],
      selectedSubcategoryIds: ['books-science', 'micro-trends'],
    });

    expect(await getFocusAreaSelections()).toEqual({
      selectedAreaIds: ['books', 'micro-learning'],
      selectedSubcategoryIds: ['books-science', 'micro-trends'],
    });
  });

  it('builds human-readable digest schedule summary', () => {
    expect(buildDigestScheduleSummary([])).toBe('Digest updates are paused');
    expect(
      buildDigestScheduleSummary([
        {
          id: '1',
          name: 'Morning Digest',
          subtitle: 'Start informed',
          icon: '☀️',
          time: '08:30 AM',
          enabled: true,
        },
      ])
    ).toBe('Updates daily at 08:30 AM');

    expect(
      buildDigestScheduleSummary([
        {
          id: '1',
          name: 'Morning Digest',
          subtitle: 'Start informed',
          icon: '☀️',
          time: '08:30 AM',
          enabled: true,
        },
        {
          id: '2',
          name: 'Midday Break',
          subtitle: 'Lunch update',
          icon: '🌤️',
          time: '12:45 PM',
          enabled: true,
        },
        {
          id: '3',
          name: 'Evening Recap',
          subtitle: 'Wrap up',
          icon: '🌙',
          time: '07:00 PM',
          enabled: true,
        },
      ])
    ).toBe('Updates 3 times daily • next at 12:45 PM');
  });

  it('normalizes stored app language codes', async () => {
    expect(await getLanguage()).toBeNull();
    await setLanguage('ES-es');
    expect(await getLanguage()).toBe('es');
  });

  it('persists widget layout toggles', async () => {
    const defaults = await getWidgetLayoutPreferences();
    expect(defaults.dailyPulse).toBe(true);
    expect(defaults.recommendations).toBe(true);

    await setWidgetLayoutPreferences({
      ...defaults,
      dailyPulse: false,
      emailDigest: false,
      recommendations: false,
      personalizedNews: false,
    });

    const stored = await getWidgetLayoutPreferences();
    expect(stored.dailyPulse).toBe(false);
    expect(stored.emailDigest).toBe(false);
    expect(stored.recommendations).toBe(false);
    expect(stored.personalizedNews).toBe(false);
    expect(stored.morningBriefing).toBe(true);
  });

  it('persists app theme preference', async () => {
    expect(await getAppTheme()).toBe('system');
    await setAppTheme('dark');
    expect(await getAppTheme()).toBe('dark');
  });
});
