import { fetchJson } from './http';
import type { TemperatureUnit } from './preferencesService';
import {
  aggregateWeatherWithBri,
  type BriWeatherObservation,
} from './chatService';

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

const LOCATION_COORDS: Record<string, Coordinates> = {
  Ljubljana: { latitude: 46.0569, longitude: 14.5058 },
  London: { latitude: 51.5072, longitude: -0.1276 },
  NewYork: { latitude: 40.7128, longitude: -74.006 },
  Tokyo: { latitude: 35.6764, longitude: 139.65 },
  Singapore: { latitude: 1.3521, longitude: 103.8198 },
  Berlin: { latitude: 52.52, longitude: 13.405 },
  Sydney: { latitude: -33.8688, longitude: 151.2093 },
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
  return location.replace(/\s+/g, '');
}

function getCoordinates(location: string): Coordinates {
  return LOCATION_COORDS[normalizeLocationKey(location)] ?? LOCATION_COORDS.London;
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
      `https://api.open-meteo.com/v1/forecast?${params.toString()}`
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
      `https://wttr.in/${encodeURIComponent(location)}?format=j1`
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
      }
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
      `https://www.7timer.info/bin/civillight.php?lon=${coordinates.longitude}&lat=${coordinates.latitude}&unit=metric&output=json&tzshift=0`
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
      `https://api.brightsky.dev/current_weather?lat=${coordinates.latitude}&lon=${coordinates.longitude}`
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
  preferredUnit: TemperatureUnit = 'C'
): Promise<WeatherCardData> {
  const coordinates = getCoordinates(location);
  const observations = await collectWeatherObservations(location, coordinates);

  const temperaturesC = observations
    .map((item) => item.tempC)
    .filter((value): value is number => isFiniteNumber(value));
  const conditions = observations
    .map((item) => item.condition)
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0);

  const fallbackTempC = fallbackAverageTempC(temperaturesC);
  const fallbackCondition = fallbackConsensusCondition(conditions);

  const briAggregation = await aggregateWeatherWithBri(location, observations);
  const avgTempC = briAggregation?.averageTempC ?? fallbackTempC;
  const safeCondition = normalizeConditionLabel(
    briAggregation?.condition ?? fallbackCondition
  );
  const safeTemp = Math.round(toTargetUnit(avgTempC, preferredUnit));
  const sourceCount = Math.max(1, observations.length);
  const usedBri = Boolean(briAggregation);

  return {
    location,
    temp: safeTemp,
    unit: preferredUnit,
    condition: safeCondition,
    description: `${usedBri ? 'Bri-averaged' : 'Averaged'} from ${sourceCount} source${
      sourceCount === 1 ? '' : 's'
    }.`,
    icon: pickIcon(safeCondition),
    sourceCount,
  };
}
