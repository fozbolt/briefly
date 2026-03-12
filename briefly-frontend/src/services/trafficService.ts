import { fetchJson } from './http';
import type { CommuteRoute } from './preferencesService';

function getApiBaseUrl(): string {
  return process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ?? '';
}

type TrafficLevel =
  | 'Light traffic'
  | 'Moderate traffic'
  | 'Heavy traffic'
  | 'Estimated drive time'
  | 'Traffic unavailable';

export interface CommuteTrafficSnapshot {
  routeLabel: string;
  summary: string;
  chipLabel: string;
  trafficLevel: TrafficLevel;
  source: 'tomtom' | 'osrm' | 'none';
  requiresRouteConfiguration: boolean;
}

const BACKEND_TRAFFIC_TIMEOUT_MS = 3500;
const TRAFFIC_CACHE_TTL_MS = 60_000;
const trafficCache = new Map<string, { expiresAt: number; snapshot: CommuteTrafficSnapshot }>();

function toTitle(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function formatRouteLabel(route: CommuteRoute): string {
  return `${toTitle(route.origin)} → ${toTitle(route.destination)}`;
}

function getRouteCacheKey(route: CommuteRoute): string {
  return `${route.origin.trim().toLowerCase()}::${route.destination.trim().toLowerCase()}`;
}

async function fetchBackendTraffic(route: CommuteRoute): Promise<CommuteTrafficSnapshot | null> {
  const apiBaseUrl = getApiBaseUrl();
  if (!apiBaseUrl) {
    return null;
  }

  try {
    return await fetchJson<CommuteTrafficSnapshot>(
      `${apiBaseUrl}/traffic/estimate?origin=${encodeURIComponent(
        route.origin
      )}&destination=${encodeURIComponent(
        route.destination
      )}`,
      undefined,
      BACKEND_TRAFFIC_TIMEOUT_MS
    );
  } catch {
    return null;
  }
}

export async function fetchCommuteTrafficSnapshot(
  route: CommuteRoute | null
): Promise<CommuteTrafficSnapshot> {
  if (!route) {
    return {
      routeLabel: '',
      summary: 'Add a commute route in Settings to get live traffic checks.',
      chipLabel: 'Add route',
      trafficLevel: 'Traffic unavailable',
      source: 'none',
      requiresRouteConfiguration: true,
    };
  }

  const cacheKey = getRouteCacheKey(route);
  const cached = trafficCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.snapshot;
  }

  const backend = await fetchBackendTraffic(route);
  if (backend) {
    trafficCache.set(cacheKey, {
      snapshot: backend,
      expiresAt: Date.now() + TRAFFIC_CACHE_TTL_MS,
    });
    return backend;
  }

  const routeLabel = formatRouteLabel(route);
  const apiBaseUrl = getApiBaseUrl();
  const unavailable: CommuteTrafficSnapshot = {
    routeLabel,
    summary: apiBaseUrl
      ? `Traffic data is currently unavailable for ${routeLabel}.`
      : 'Traffic data is unavailable until the backend API is configured.',
    chipLabel: apiBaseUrl ? 'Traffic n/a' : 'API required',
    trafficLevel: 'Traffic unavailable',
    source: 'none',
    requiresRouteConfiguration: false,
  };
  trafficCache.set(cacheKey, {
    snapshot: unavailable,
    expiresAt: Date.now() + TRAFFIC_CACHE_TTL_MS,
  });
  return unavailable;
}

export function clearTrafficCacheForTests(): void {
  trafficCache.clear();
}
