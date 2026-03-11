import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  buildDigestScheduleSummary,
  clearCommuteRoute,
  clearUserPreferencesForTests,
  getFocusAreaSelections,
  getLanguage,
  getNewsCategoryPreferences,
  getCommuteRoute,
  getTemperatureUnit,
  getWeatherLocations,
  setFocusAreaSelections,
  setLanguage,
  setNewsCategoryPreferences,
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
    setStorageAdapterForTests(createMemoryAdapter());
    await clearUserPreferencesForTests();
  });

  afterEach(() => {
    resetStorageAdapterForTests();
  });

  it('persists and reads weather temperature unit', async () => {
    expect(await getTemperatureUnit()).toBe('C');

    await setTemperatureUnit('F');
    expect(await getTemperatureUnit()).toBe('F');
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
  });

  it('normalizes stored app language codes', async () => {
    expect(await getLanguage()).toBeNull();
    await setLanguage('ES-es');
    expect(await getLanguage()).toBe('es');
  });
});
