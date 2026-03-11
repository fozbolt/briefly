import { fetchJson } from './http';
import type { CommuteRoute } from './preferencesService';

interface GoogleDirectionsResponse {
  routes?: Array<{
    legs?: Array<{
      duration?: { value?: number };
      duration_in_traffic?: { value?: number };
      distance?: { value?: number };
    }>;
  }>;
}

interface NominatimResult {
  lat?: string;
  lon?: string;
}

interface OsrmRouteResponse {
  routes?: Array<{
    duration?: number;
    distance?: number;
  }>;
}

interface Coordinate {
  lat: number;
  lon: number;
}

type TrafficLevel = 'Light traffic' | 'Moderate traffic' | 'Heavy traffic' | 'Traffic unavailable';

export interface CommuteTrafficSnapshot {
  routeLabel: string;
  summary: string;
  chipLabel: string;
  trafficLevel: TrafficLevel;
  source: 'google' | 'osrm' | 'none';
  requiresRouteConfiguration: boolean;
}

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
const NOMINATIM_USER_AGENT = 'briefly-prototype/1.0 (contact: support@briefly.app)';

function toTitle(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function formatRouteLabel(route: CommuteRoute): string {
  return `${toTitle(route.origin)} → ${toTitle(route.destination)}`;
}

function toMinutes(seconds: number): number {
  return Math.max(1, Math.round(seconds / 60));
}

function classifyByDelay(delayRatio: number): TrafficLevel {
  if (delayRatio >= 0.35) {
    return 'Heavy traffic';
  }
  if (delayRatio >= 0.15) {
    return 'Moderate traffic';
  }
  return 'Light traffic';
}

function classifyByAverageSpeed(distanceKm: number, durationMinutes: number): TrafficLevel {
  const speedKmh = distanceKm / (durationMinutes / 60);
  if (!Number.isFinite(speedKmh) || speedKmh <= 0) {
    return 'Traffic unavailable';
  }
  if (speedKmh < 22) {
    return 'Heavy traffic';
  }
  if (speedKmh < 36) {
    return 'Moderate traffic';
  }
  return 'Light traffic';
}

function buildSummary(trafficLevel: TrafficLevel, durationMin: number, routeLabel: string): string {
  if (trafficLevel === 'Traffic unavailable') {
    return `Traffic data is currently unavailable for ${routeLabel}.`;
  }
  return `${trafficLevel} on your commute (${durationMin} min).`;
}

async function fetchGoogleTraffic(route: CommuteRoute): Promise<CommuteTrafficSnapshot | null> {
  if (!GOOGLE_MAPS_API_KEY) {
    return null;
  }

  try {
    const response = await fetchJson<GoogleDirectionsResponse>(
      `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(
        route.origin
      )}&destination=${encodeURIComponent(
        route.destination
      )}&departure_time=now&traffic_model=best_guess&key=${encodeURIComponent(
        GOOGLE_MAPS_API_KEY
      )}`
    );

    const leg = response.routes?.[0]?.legs?.[0];
    const durationWithTrafficSec = leg?.duration_in_traffic?.value;
    const baselineSec = leg?.duration?.value;
    const distanceMeters = leg?.distance?.value;
    if (
      typeof durationWithTrafficSec !== 'number' ||
      typeof baselineSec !== 'number' ||
      typeof distanceMeters !== 'number' ||
      baselineSec <= 0
    ) {
      return null;
    }

    const durationMin = toMinutes(durationWithTrafficSec);
    const delayRatio = Math.max(0, durationWithTrafficSec - baselineSec) / baselineSec;
    const level = classifyByDelay(delayRatio);
    const routeLabel = formatRouteLabel(route);
    return {
      routeLabel,
      summary: buildSummary(level, durationMin, routeLabel),
      chipLabel: `${durationMin}m • ${level.replace(' traffic', '')}`,
      trafficLevel: level,
      source: 'google',
      requiresRouteConfiguration: false,
    };
  } catch {
    return null;
  }
}

async function geocodeWithNominatim(query: string): Promise<Coordinate | null> {
  try {
    const results = await fetchJson<NominatimResult[]>(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        query
      )}&format=jsonv2&limit=1`,
      {
        headers: {
          'User-Agent': NOMINATIM_USER_AGENT,
          'Accept-Language': 'en',
        },
      }
    );

    const first = results[0];
    const lat = Number(first?.lat ?? NaN);
    const lon = Number(first?.lon ?? NaN);
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      return null;
    }
    return { lat, lon };
  } catch {
    return null;
  }
}

async function fetchOsrmTraffic(route: CommuteRoute): Promise<CommuteTrafficSnapshot | null> {
  const [origin, destination] = await Promise.all([
    geocodeWithNominatim(route.origin),
    geocodeWithNominatim(route.destination),
  ]);
  if (!origin || !destination) {
    return null;
  }

  try {
    const response = await fetchJson<OsrmRouteResponse>(
      `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=false`
    );
    const leg = response.routes?.[0];
    const durationSec = leg?.duration;
    const distanceMeters = leg?.distance;
    if (typeof durationSec !== 'number' || typeof distanceMeters !== 'number') {
      return null;
    }

    const durationMin = toMinutes(durationSec);
    const distanceKm = distanceMeters / 1000;
    const level = classifyByAverageSpeed(distanceKm, durationMin);
    const routeLabel = formatRouteLabel(route);
    return {
      routeLabel,
      summary: buildSummary(level, durationMin, routeLabel),
      chipLabel: `${durationMin}m • ${level.replace(' traffic', '')}`,
      trafficLevel: level,
      source: 'osrm',
      requiresRouteConfiguration: false,
    };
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

  const google = await fetchGoogleTraffic(route);
  if (google) {
    return google;
  }

  const osrm = await fetchOsrmTraffic(route);
  if (osrm) {
    return osrm;
  }

  const routeLabel = formatRouteLabel(route);
  return {
    routeLabel,
    summary: `Traffic data is currently unavailable for ${routeLabel}.`,
    chipLabel: 'Traffic n/a',
    trafficLevel: 'Traffic unavailable',
    source: 'none',
    requiresRouteConfiguration: false,
  };
}
