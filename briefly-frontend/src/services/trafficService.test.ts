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

  it('shows backend-required fallback when no API base URL is configured', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = '';

    const snapshot = await fetchCommuteTrafficSnapshot({
      origin: 'Ljubljana',
      destination: 'Kranj',
    });

    expect(snapshot.source).toBe('none');
    expect(snapshot.chipLabel).toBe('API required');
    expect(snapshot.summary).toContain('backend API is configured');
  });
});
