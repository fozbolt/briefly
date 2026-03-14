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
  source: 'tomtom' | 'osrm' | 'heuristic' | 'none';
  requiresRouteConfiguration: boolean;
}

const BACKEND_TRAFFIC_TIMEOUT_MS = 5000;
const GEOCODE_TIMEOUT_MS = 4000;
const DIRECT_ROUTE_TIMEOUT_MS = 5000;
const TRAFFIC_CACHE_TTL_MS = 60_000;
const trafficCache = new Map<string, { expiresAt: number; snapshot: CommuteTrafficSnapshot }>();

interface NominatimResult {
  lat?: string;
  lon?: string;
}

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    latitude?: number;
    longitude?: number;
  }>;
}

interface PhotonGeocodeResponse {
  features?: Array<{
    geometry?: {
      coordinates?: [number, number];
    };
  }>;
}

interface OsrmRouteResponse {
  routes?: Array<{
    duration?: number;
  }>;
}

function toTitle(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function buildGeocodeQueries(value: string): string[] {
  const trimmed = toTitle(value);
  if (!trimmed) {
    return [];
  }
  const deAccented = trimmed.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const withoutPostal = trimmed.replace(/\b\d{4,6}\b/g, ' ').replace(/\s+/g, ' ').trim();
  const normalizedWithoutPostal = withoutPostal ? toTitle(withoutPostal) : '';
  const normalizedAsciiWithoutPostal = normalizedWithoutPostal
    ? normalizedWithoutPostal.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    : '';
  return [trimmed, normalizedWithoutPostal, deAccented, normalizedAsciiWithoutPostal].filter(
    (item, index, list) => item.length > 0 && list.indexOf(item) === index
  );
}

function formatRouteLabel(route: CommuteRoute): string {
  return `${toTitle(route.origin)} → ${toTitle(route.destination)}`;
}

function getRouteCacheKey(route: CommuteRoute): string {
  return `${route.origin.trim().toLowerCase()}::${route.destination.trim().toLowerCase()}`;
}

function toMinutes(seconds: number): number {
  return Math.max(1, Math.round(seconds / 60));
}

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function haversineKm(left: { lat: number; lon: number }, right: { lat: number; lon: number }): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(right.lat - left.lat);
  const dLon = toRadians(right.lon - left.lon);
  const lat1 = toRadians(left.lat);
  const lat2 = toRadians(right.lat);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function estimateDriveMinutesFromDistance(distanceKm: number): number {
  const roadMultiplier = distanceKm < 10 ? 1.5 : distanceKm < 40 ? 1.35 : 1.25;
  const adjustedKm = Math.max(1, distanceKm * roadMultiplier);
  const averageSpeedKmh = distanceKm < 8 ? 28 : distanceKm < 25 ? 42 : distanceKm < 100 ? 65 : 85;
  return Math.max(5, Math.round((adjustedKm / averageSpeedKmh) * 60));
}

function buildHeuristicEstimate(
  route: CommuteRoute,
  origin: { lat: number; lon: number },
  destination: { lat: number; lon: number }
): CommuteTrafficSnapshot {
  const routeLabel = formatRouteLabel(route);
  const distanceKm = haversineKm(origin, destination);
  const durationMinutes = estimateDriveMinutesFromDistance(distanceKm);
  return {
    routeLabel,
    summary: `Estimated commute time based on route distance (${durationMinutes} min).`,
    chipLabel: `${durationMinutes}m • Estimate`,
    trafficLevel: 'Estimated drive time',
    source: 'heuristic',
    requiresRouteConfiguration: false,
  };
}

async function geocodeLocation(query: string): Promise<{ lat: number; lon: number } | null> {
  for (const candidate of buildGeocodeQueries(query)) {
    try {
      const openMeteo = await fetchJson<OpenMeteoGeocodeResponse>(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          candidate
        )}&count=1&language=en&format=json`,
        {
          headers: {
            Accept: 'application/json',
          },
        },
        GEOCODE_TIMEOUT_MS
      );
      const openMeteoResult = openMeteo.results?.[0];
      const openMeteoLat = Number(openMeteoResult?.latitude ?? NaN);
      const openMeteoLon = Number(openMeteoResult?.longitude ?? NaN);
      if (Number.isFinite(openMeteoLat) && Number.isFinite(openMeteoLon)) {
        return { lat: openMeteoLat, lon: openMeteoLon };
      }
    } catch {
      // try next source
    }

    try {
      const results = await fetchJson<NominatimResult[]>(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(
          candidate
        )}`,
        {
          headers: {
            Accept: 'application/json',
            'Accept-Language': 'en',
          },
        },
        GEOCODE_TIMEOUT_MS
      );
      const first = results[0];
      const lat = Number(first?.lat ?? NaN);
      const lon = Number(first?.lon ?? NaN);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        return { lat, lon };
      }
    } catch {
      // try next query
    }

    try {
      const photon = await fetchJson<PhotonGeocodeResponse>(
        `https://photon.komoot.io/api/?q=${encodeURIComponent(candidate)}&limit=1`,
        {
          headers: {
            Accept: 'application/json',
          },
        },
        GEOCODE_TIMEOUT_MS
      );
      const coordinates = photon.features?.[0]?.geometry?.coordinates;
      const lon = Number(coordinates?.[0] ?? NaN);
      const lat = Number(coordinates?.[1] ?? NaN);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        return { lat, lon };
      }
    } catch {
      // try next query
    }
  }

  return null;
}

async function fetchDirectOsrmEstimate(route: CommuteRoute): Promise<CommuteTrafficSnapshot | null> {
  const [origin, destination] = await Promise.all([
    geocodeLocation(route.origin),
    geocodeLocation(route.destination),
  ]);

  if (!origin || !destination) {
    return null;
  }

  try {
    const response = await fetchJson<OsrmRouteResponse>(
      `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=false`,
      undefined,
      DIRECT_ROUTE_TIMEOUT_MS
    );
    const duration = response.routes?.[0]?.duration;
    if (!duration) {
      return buildHeuristicEstimate(route, origin, destination);
    }
    const routeLabel = formatRouteLabel(route);
    const durationMinutes = toMinutes(duration);
    return {
      routeLabel,
      summary: `Estimated drive time on your commute (${durationMinutes} min).`,
      chipLabel: `${durationMinutes}m • Estimate`,
      trafficLevel: 'Estimated drive time',
      source: 'osrm',
      requiresRouteConfiguration: false,
    };
  } catch {
    return buildHeuristicEstimate(route, origin, destination);
  }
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
  if (
    backend &&
    (backend.source !== 'none' ||
      backend.requiresRouteConfiguration ||
      backend.trafficLevel !== 'Traffic unavailable')
  ) {
    trafficCache.set(cacheKey, {
      snapshot: backend,
      expiresAt: Date.now() + TRAFFIC_CACHE_TTL_MS,
    });
    return backend;
  }

  const directEstimate = await fetchDirectOsrmEstimate(route);
  if (directEstimate) {
    trafficCache.set(cacheKey, {
      snapshot: directEstimate,
      expiresAt: Date.now() + TRAFFIC_CACHE_TTL_MS,
    });
    return directEstimate;
  }

  const routeLabel = formatRouteLabel(route);
  const unavailable: CommuteTrafficSnapshot = {
    routeLabel,
    summary: `Traffic data is currently unavailable for ${routeLabel}.`,
    chipLabel: 'Traffic n/a',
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
