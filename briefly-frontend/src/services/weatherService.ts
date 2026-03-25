import { fetchJson } from './http';
import type { TemperatureUnit } from './preferencesService';

interface BriWeatherObservation {
  source: string;
  tempC?: number;
  condition?: string;
}

interface Coordinates {
  latitude: number;
  longitude: number;
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
  };
}

interface WttrResponse {
  current_condition?: Array<{
    temp_C?: string;
    weatherDesc?: Array<{ value?: string }>;
  }>;
}

interface MetNoResponse {
  properties?: {
    timeseries?: Array<{
      data?: {
        instant?: {
          details?: {
            air_temperature?: number;
          };
        };
        next_1_hours?: {
          summary?: {
            symbol_code?: string;
          };
        };
      };
    }>;
  };
}

interface SevenTimerCivillightResponse {
  dataseries?: Array<{
    weather?: string;
    temp2m?: {
      max?: number;
      min?: number;
    };
  }>;
}

interface BrightSkyResponse {
  weather?: {
    temperature?: number;
    condition?: string;
    cloud_cover?: number;
  };
}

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

export interface WeatherCardData {
  location: string;
  temp: number;
  unit: TemperatureUnit;
  condition: string;
  description: string;
  icon: string;
  sourceCount: number;
}

export const WEATHER_SOURCE_CATALOG = [
  'Open-Meteo (best match)',
  'Open-Meteo (GFS)',
  'Open-Meteo (ECMWF)',
  'wttr.in',
  'MET Norway (met.no)',
  '7Timer',
  'Bright Sky',
] as const;

const NOMINATIM_USER_AGENT = 'briefly-prototype/1.0 (contact: support@briefly.app)';
const WEATHER_CACHE_TTL_MS = 90_000;
const WEATHER_FETCH_TIMEOUT_MS = 4500;
const WEATHER_GEOCODE_TIMEOUT_MS = 3500;
const coordinateCache = new Map<string, Coordinates>();
const weatherCache = new Map<
  string,
  {
    expiresAt: number;
    data: WeatherCardData;
  }
>();

const LOCATION_COORDS: Record<string, Coordinates> = {
  ljubljana: { latitude: 46.0569, longitude: 14.5058 },
  london: { latitude: 51.5072, longitude: -0.1276 },
  newyork: { latitude: 40.7128, longitude: -74.006 },
  tokyo: { latitude: 35.6764, longitude: 139.65 },
  singapore: { latitude: 1.3521, longitude: 103.8198 },
  berlin: { latitude: 52.52, longitude: 13.405 },
  sydney: { latitude: -33.8688, longitude: 151.2093 },
};

const WEATHER_CODE_TO_TEXT: Record<number, string> = {
  0: 'Clear',
  1: 'Mostly Clear',
  2: 'Partly Cloudy',
  3: 'Cloudy',
  45: 'Fog',
  48: 'Fog',
  51: 'Light Drizzle',
  53: 'Drizzle',
  55: 'Dense Drizzle',
  56: 'Freezing Drizzle',
  57: 'Freezing Drizzle',
  61: 'Light Rain',
  63: 'Rain',
  65: 'Heavy Rain',
  66: 'Freezing Rain',
  67: 'Freezing Rain',
  71: 'Light Snow',
  73: 'Snow',
  75: 'Heavy Snow',
  77: 'Snow Grains',
  80: 'Rain Showers',
  81: 'Rain Showers',
  82: 'Violent Rain Showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm',
  99: 'Thunderstorm',
};

function toF(celsius: number): number {
  return celsius * 1.8 + 32;
}

function toTargetUnit(celsius: number, unit: TemperatureUnit): number {
  if (unit === 'C') {
    return celsius;
  }
  return toF(celsius);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function metNoSymbolToCondition(symbol?: string): string {
  const value = (symbol ?? '').toLowerCase();
  if (value.includes('thunder')) return 'Thunderstorm';
  if (value.includes('snow')) return 'Snow';
  if (value.includes('rain') || value.includes('sleet') || value.includes('drizzle')) return 'Rain';
  if (value.includes('fog')) return 'Fog';
  if (value.includes('partly')) return 'Partly Cloudy';
  if (value.includes('cloudy')) return 'Cloudy';
  if (value.includes('clear') || value.includes('fair')) return 'Clear';
  return 'Variable';
}

function sevenTimerCodeToCondition(code?: string): string {
  const value = (code ?? '').toLowerCase();
  if (value.includes('thunder')) return 'Thunderstorm';
  if (value.includes('snow')) return 'Snow';
  if (value.includes('rain') || value.includes('shower')) return 'Rain';
  if (value.includes('fog')) return 'Fog';
  if (value.includes('pcloudy')) return 'Partly Cloudy';
  if (value.includes('mcloudy') || value.includes('cloudy') || value.includes('overcast')) return 'Cloudy';
  if (value.includes('clear') || value.includes('sunny')) return 'Clear';
  return 'Variable';
}

function brightSkyConditionToLabel(condition?: string, cloudCover?: number): string {
  const value = (condition ?? '').toLowerCase();
  if (value.includes('thunder')) return 'Thunderstorm';
  if (value.includes('snow')) return 'Snow';
  if (value.includes('rain') || value.includes('shower')) return 'Rain';
  if (value.includes('fog') || value.includes('mist') || value.includes('haze')) return 'Fog';
  if (value.includes('cloud')) return 'Cloudy';
  if (value.includes('clear') || value.includes('sun')) return 'Clear';
  if (value.includes('dry')) {
    if (isFiniteNumber(cloudCover)) {
      if (cloudCover >= 75) return 'Cloudy';
      if (cloudCover >= 30) return 'Partly Cloudy';
      return 'Clear';
    }
    return 'Variable';
  }
  return isFiniteNumber(cloudCover)
    ? cloudCover >= 75
      ? 'Cloudy'
      : cloudCover >= 30
        ? 'Partly Cloudy'
        : 'Clear'
    : 'Variable';
}

function pickIcon(condition: string): string {
  const text = condition.toLowerCase();
  if (text.includes('thunder')) return '⛈️';
  if (text.includes('snow')) return '🌨️';
  if (text.includes('rain') || text.includes('drizzle')) return '🌧️';
  if (text.includes('cloud')) return '☁️';
  if (text.includes('fog')) return '🌫️';
  return '⛅';
}

function normalizeLocationKey(location: string): string {
  return location.trim().toLowerCase().replace(/\s+/g, '');
}

function buildGeocodeQueries(location: string): string[] {
  const trimmed = location.trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return [];
  }

  const deAccented = trimmed.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const withoutPostal = trimmed.replace(/\b\d{4,6}\b/g, ' ').replace(/\s+/g, ' ').trim();
  const queries = [trimmed, withoutPostal, deAccented, deAccented.replace(/\b\d{4,6}\b/g, ' ').replace(/\s+/g, ' ').trim()];
  return queries.filter((value, index, list) => value.length > 0 && list.indexOf(value) === index);
}

function getKnownCoordinates(location: string): Coordinates | null {
  return LOCATION_COORDS[normalizeLocationKey(location)] ?? null;
}

async function geocodeLocation(location: string): Promise<Coordinates | null> {
  for (const query of buildGeocodeQueries(location)) {
    try {
      const openMeteo = await fetchJson<OpenMeteoGeocodeResponse>(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          query
        )}&count=1&language=en&format=json`,
        {
          headers: {
            Accept: 'application/json',
          },
        },
        WEATHER_GEOCODE_TIMEOUT_MS
      );
      const hit = openMeteo.results?.[0];
      const latitude = Number(hit?.latitude ?? NaN);
      const longitude = Number(hit?.longitude ?? NaN);
      if (!Number.isNaN(latitude) && !Number.isNaN(longitude)) {
        return { latitude, longitude };
      }
    } catch {
      // try next source
    }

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
        },
        WEATHER_GEOCODE_TIMEOUT_MS
      );

      const first = results[0];
      const latitude = Number(first?.lat ?? NaN);
      const longitude = Number(first?.lon ?? NaN);
      if (!Number.isNaN(latitude) && !Number.isNaN(longitude)) {
        return { latitude, longitude };
      }
    } catch {
      // try next query
    }
  }

  return null;
}

async function resolveCoordinates(location: string): Promise<Coordinates | null> {
  const normalizedKey = normalizeLocationKey(location);
  const known = getKnownCoordinates(location);
  if (known) {
    return known;
  }

  const cached = coordinateCache.get(normalizedKey);
  if (cached) {
    return cached;
  }

  const resolved = await geocodeLocation(location);
  if (resolved) {
    coordinateCache.set(normalizedKey, resolved);
  }
  return resolved;
}

function normalizeConditionLabel(input: string): string {
  const value = input.trim().toLowerCase();
  if (!value) return 'Variable';
  if (value.includes('thunder')) return 'Thunderstorm';
  if (value.includes('snow') || value.includes('blizzard')) return 'Snow';
  if (
    value.includes('rain') ||
    value.includes('drizzle') ||
    value.includes('shower')
  ) {
    return 'Rain';
  }
  if (value.includes('fog') || value.includes('mist') || value.includes('haze')) {
    return 'Fog';
  }
  if (
    value.includes('partly') ||
    value.includes('partialy') ||
    value.includes('partly cloudy') ||
    value.includes('claudy')
  ) {
    return 'Partly Cloudy';
  }
  if (value.includes('cloud')) return 'Cloudy';
  if (value.includes('clear') || value.includes('fair') || value.includes('sunny')) {
    return 'Clear';
  }
  return 'Variable';
}

function fallbackAverageTempC(temperaturesC: number[]): number {
  if (temperaturesC.length === 0) {
    return 22;
  }
  return temperaturesC.reduce((total, value) => total + value, 0) / temperaturesC.length;
}

function fallbackConsensusCondition(conditions: string[]): string {
  const normalized = conditions
    .map((value) => normalizeConditionLabel(value))
    .filter((value) => value.length > 0);

  if (normalized.length === 0) {
    return 'Partly Cloudy';
  }

  const scores = new Map<string, { count: number; firstSeenAt: number }>();
  normalized.forEach((condition, index) => {
    const current = scores.get(condition);
    if (current) {
      current.count += 1;
      return;
    }
    scores.set(condition, { count: 1, firstSeenAt: index });
  });

  const best = Array.from(scores.entries()).sort((a, b) => {
    const countDelta = b[1].count - a[1].count;
    if (countDelta !== 0) {
      return countDelta;
    }
    return a[1].firstSeenAt - b[1].firstSeenAt;
  })[0];

  return best ? best[0] : 'Partly Cloudy';
}

function hasUsefulObservation(observation: BriWeatherObservation): boolean {
  return isFiniteNumber(observation.tempC) || typeof observation.condition === 'string';
}

async function fetchOpenMeteoObservation(
  coordinates: Coordinates,
  source: string,
  model?: string
): Promise<BriWeatherObservation | null> {
  try {
    const params = new URLSearchParams({
      latitude: String(coordinates.latitude),
      longitude: String(coordinates.longitude),
      current: 'temperature_2m,weather_code',
      temperature_unit: 'celsius',
    });
    if (model) {
      params.set('models', model);
    }
    const openMeteo = await fetchJson<OpenMeteoResponse>(
      `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
      undefined,
      WEATHER_FETCH_TIMEOUT_MS
    );
    const temp = openMeteo.current?.temperature_2m;
    const weatherCode = openMeteo.current?.weather_code;
    const condition =
      typeof weatherCode === 'number'
        ? WEATHER_CODE_TO_TEXT[weatherCode] ?? 'Variable'
        : undefined;
    const observation: BriWeatherObservation = {
      source,
      tempC: isFiniteNumber(temp) ? temp : undefined,
      condition,
    };
    return hasUsefulObservation(observation) ? observation : null;
  } catch {
    return null;
  }
}

async function fetchWttrObservation(location: string): Promise<BriWeatherObservation | null> {
  try {
    const wttr = await fetchJson<WttrResponse>(
      `https://wttr.in/${encodeURIComponent(location)}?format=j1`,
      undefined,
      WEATHER_FETCH_TIMEOUT_MS
    );
    const first = wttr.current_condition?.[0];
    const tempC = Number(first?.temp_C ?? NaN);
    const condition = first?.weatherDesc?.[0]?.value;
    const observation: BriWeatherObservation = {
      source: 'wttr.in',
      tempC: Number.isNaN(tempC) ? undefined : tempC,
      condition,
    };
    return hasUsefulObservation(observation) ? observation : null;
  } catch {
    return null;
  }
}

async function fetchMetNoObservation(
  coordinates: Coordinates
): Promise<BriWeatherObservation | null> {
  try {
    const metNo = await fetchJson<MetNoResponse>(
      `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${coordinates.latitude}&lon=${coordinates.longitude}`,
      {
        headers: {
          'User-Agent': 'briefly-prototype/1.0',
        },
      },
      WEATHER_FETCH_TIMEOUT_MS
    );
    const first = metNo.properties?.timeseries?.[0];
    const temp = first?.data?.instant?.details?.air_temperature;
    const symbol = first?.data?.next_1_hours?.summary?.symbol_code;
    const observation: BriWeatherObservation = {
      source: 'met.no',
      tempC: isFiniteNumber(temp) ? temp : undefined,
      condition: symbol ? metNoSymbolToCondition(symbol) : undefined,
    };
    return hasUsefulObservation(observation) ? observation : null;
  } catch {
    return null;
  }
}

async function fetchSevenTimerObservation(
  coordinates: Coordinates
): Promise<BriWeatherObservation | null> {
  try {
    const sevenTimer = await fetchJson<SevenTimerCivillightResponse>(
      `https://www.7timer.info/bin/civillight.php?lon=${coordinates.longitude}&lat=${coordinates.latitude}&unit=metric&output=json&tzshift=0`,
      undefined,
      WEATHER_FETCH_TIMEOUT_MS
    );
    const first = sevenTimer.dataseries?.[0];
    const max = first?.temp2m?.max;
    const min = first?.temp2m?.min;
    const values = [max, min].filter(
      (value): value is number => isFiniteNumber(value) && value > -200
    );
    const tempC =
      values.length > 0
        ? values.reduce((total, value) => total + value, 0) / values.length
        : undefined;
    const observation: BriWeatherObservation = {
      source: '7timer',
      tempC,
      condition: sevenTimerCodeToCondition(first?.weather),
    };
    return hasUsefulObservation(observation) ? observation : null;
  } catch {
    return null;
  }
}

async function fetchBrightSkyObservation(
  coordinates: Coordinates
): Promise<BriWeatherObservation | null> {
  try {
    const brightSky = await fetchJson<BrightSkyResponse>(
      `https://api.brightsky.dev/current_weather?lat=${coordinates.latitude}&lon=${coordinates.longitude}`,
      undefined,
      WEATHER_FETCH_TIMEOUT_MS
    );
    const weather = brightSky.weather;
    const observation: BriWeatherObservation = {
      source: 'brightsky',
      tempC: isFiniteNumber(weather?.temperature) ? weather.temperature : undefined,
      condition: brightSkyConditionToLabel(weather?.condition, weather?.cloud_cover),
    };
    return hasUsefulObservation(observation) ? observation : null;
  } catch {
    return null;
  }
}

async function collectWeatherObservations(
  location: string,
  coordinates: Coordinates
): Promise<BriWeatherObservation[]> {
  const results = await Promise.allSettled([
    fetchOpenMeteoObservation(coordinates, 'open-meteo'),
    fetchOpenMeteoObservation(coordinates, 'open-meteo-gfs', 'gfs_seamless'),
    fetchOpenMeteoObservation(coordinates, 'open-meteo-ecmwf', 'ecmwf_ifs04'),
    fetchWttrObservation(location),
    fetchMetNoObservation(coordinates),
    fetchSevenTimerObservation(coordinates),
    fetchBrightSkyObservation(coordinates),
  ]);

  return results
    .filter(
      (result): result is PromiseFulfilledResult<BriWeatherObservation | null> =>
        result.status === 'fulfilled'
    )
    .map((result) => result.value)
    .filter((observation): observation is BriWeatherObservation => Boolean(observation));
}

export async function fetchAggregatedWeather(
  location: string,
  preferredUnit: TemperatureUnit = 'C',
  forceRefresh = false
): Promise<WeatherCardData> {
  const normalizedLocation = location.trim();
  const cacheKey = `${normalizeLocationKey(normalizedLocation)}:${preferredUnit}`;
  const cached = weatherCache.get(cacheKey);

  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const coordinates = await resolveCoordinates(normalizedLocation);
  if (!coordinates) {
    const fallback = {
      location: normalizedLocation,
      temp: preferredUnit === 'C' ? 0 : 32,
      unit: preferredUnit,
      condition: 'Unavailable',
      description: 'We could not resolve this location yet.',
      icon: '📍',
      sourceCount: 0,
    } satisfies WeatherCardData;
    weatherCache.set(cacheKey, {
      data: fallback,
      expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
    });
    return fallback;
  }
  const observations = await collectWeatherObservations(location, coordinates);

  const temperaturesC = observations
    .map((item) => item.tempC)
    .filter((value): value is number => isFiniteNumber(value));
  const conditions = observations
    .map((item) => item.condition)
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0);

  const fallbackTempC = fallbackAverageTempC(temperaturesC);
  const fallbackCondition = fallbackConsensusCondition(conditions);

  const briAggregation = await import('./chatService')
    .then(({ aggregateWeatherWithBri }) => aggregateWeatherWithBri(location, observations))
    .catch(() => null);
  const avgTempC = briAggregation?.averageTempC ?? fallbackTempC;
  const safeCondition = normalizeConditionLabel(
    briAggregation?.condition ?? fallbackCondition
  );
  const safeTemp = Math.round(toTargetUnit(avgTempC, preferredUnit));
  const sourceCount = Math.max(1, observations.length);
  const usedBri = Boolean(briAggregation);

  const aggregated = {
    location: normalizedLocation,
    temp: safeTemp,
    unit: preferredUnit,
    condition: safeCondition,
    description: `${usedBri ? 'Bri-averaged' : 'Averaged'} from ${sourceCount} source${
      sourceCount === 1 ? '' : 's'
    }.`,
    icon: pickIcon(safeCondition),
    sourceCount,
  } satisfies WeatherCardData;

  weatherCache.set(cacheKey, {
    data: aggregated,
    expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
  });

  return aggregated;
}
