import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  buildDigestScheduleSummary,
  clearUserPreferencesForTests,
  getTemperatureUnit,
  getWeatherLocations,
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
    expect(await getTemperatureUnit()).toBe('F');

    await setTemperatureUnit('C');
    expect(await getTemperatureUnit()).toBe('C');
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
});
