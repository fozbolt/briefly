import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const serviceMocks = vi.hoisted(() => ({
  fetchJson: vi.fn(),
}));

vi.mock('./http', () => ({
  fetchJson: serviceMocks.fetchJson,
}));

import { clearTrafficCacheForTests, fetchCommuteTrafficSnapshot } from './trafficService';

describe('trafficService', () => {
  const originalApiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'http://localhost:3001/api';
    vi.clearAllMocks();
    clearTrafficCacheForTests();
  });

  afterAll(() => {
    process.env.EXPO_PUBLIC_API_BASE_URL = originalApiBaseUrl;
  });

  it('prompts route setup when no commute route is configured', async () => {
    const snapshot = await fetchCommuteTrafficSnapshot(null);

    expect(snapshot.requiresRouteConfiguration).toBe(true);
    expect(snapshot.chipLabel).toBe('Add route');
    expect(snapshot.summary).toContain('Add a commute route');
  });

  it('uses backend traffic data and returns the server response', async () => {
    serviceMocks.fetchJson.mockResolvedValue({
      routeLabel: 'Ljubljana → Kranj',
      summary: 'Estimated drive time on your commute (74 min).',
      chipLabel: '74m • Estimate',
      trafficLevel: 'Estimated drive time',
      source: 'osrm',
      requiresRouteConfiguration: false,
    });

    const snapshot = await fetchCommuteTrafficSnapshot({
      origin: 'Ljubljana',
      destination: 'Kranj',
    });

    expect(snapshot.source).toBe('osrm');
    expect(snapshot.trafficLevel).toBe('Estimated drive time');
    expect(snapshot.summary).toBe('Estimated drive time on your commute (74 min).');
    expect(snapshot.chipLabel).toBe('74m • Estimate');
    expect(serviceMocks.fetchJson).toHaveBeenCalledTimes(1);
  });

  it('falls back to a direct OSRM estimate when the backend is unavailable', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = '';
    serviceMocks.fetchJson
      .mockResolvedValueOnce({ results: [{ latitude: 46.0569, longitude: 14.5058 }] })
      .mockResolvedValueOnce({ results: [{ latitude: 46.2389, longitude: 14.3556 }] })
      .mockResolvedValueOnce({
        routes: [{ duration: 4440 }],
      });

    const snapshot = await fetchCommuteTrafficSnapshot({
      origin: 'Ljubljana',
      destination: 'Kranj',
    });

    expect(snapshot.source).toBe('osrm');
    expect(snapshot.chipLabel).toBe('74m • Estimate');
    expect(snapshot.summary).toContain('Estimated drive time');
  });

  it('ignores an unavailable backend snapshot and still tries the direct estimate', async () => {
    serviceMocks.fetchJson
      .mockResolvedValueOnce({
        routeLabel: 'Ljubljana → Kranj',
        summary: 'Traffic data is currently unavailable for Ljubljana → Kranj.',
        chipLabel: 'Traffic n/a',
        trafficLevel: 'Traffic unavailable',
        source: 'none',
        requiresRouteConfiguration: false,
      })
      .mockResolvedValueOnce({ results: [{ latitude: 46.0569, longitude: 14.5058 }] })
      .mockResolvedValueOnce({ results: [{ latitude: 46.2389, longitude: 14.3556 }] })
      .mockResolvedValueOnce({
        routes: [{ duration: 4440 }],
      });

    const snapshot = await fetchCommuteTrafficSnapshot({
      origin: 'Ljubljana',
      destination: 'Kranj',
    });

    expect(snapshot.source).toBe('osrm');
    expect(snapshot.summary).toBe('Estimated drive time on your commute (74 min).');
  });

  it('falls back to heuristic estimate when routing fails after geocoding succeeds', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = '';
    serviceMocks.fetchJson
      .mockResolvedValueOnce({ results: [{ latitude: 46.0569, longitude: 14.5058 }] })
      .mockResolvedValueOnce({ results: [{ latitude: 46.2389, longitude: 14.3556 }] })
      .mockRejectedValueOnce(new Error('OSRM unavailable'));

    const snapshot = await fetchCommuteTrafficSnapshot({
      origin: 'Ljubljana',
      destination: 'Kranj',
    });

    expect(snapshot.source).toBe('heuristic');
    expect(snapshot.trafficLevel).toBe('Estimated drive time');
    expect(snapshot.summary).toContain('Estimated commute time based on route distance');
  });
});
