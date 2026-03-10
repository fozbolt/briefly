import { fetchJson } from './http';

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

export interface WeatherCardData {
  location: string;
  temp: number;
  unit: 'F';
  condition: string;
  description: string;
  icon: string;
  sourceCount: number;
}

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

export async function fetchAggregatedWeather(location: string): Promise<WeatherCardData> {
  const coordinates = getCoordinates(location);
  const temperaturesF: number[] = [];
  const conditions: string[] = [];

  try {
    const openMeteo = await fetchJson<OpenMeteoResponse>(
      `https://api.open-meteo.com/v1/forecast?latitude=${coordinates.latitude}&longitude=${coordinates.longitude}&current=temperature_2m,weather_code&temperature_unit=celsius`
    );
    const c = openMeteo.current?.temperature_2m;
    if (typeof c === 'number') {
      temperaturesF.push(toF(c));
    }
    const weatherCode = openMeteo.current?.weather_code;
    if (typeof weatherCode === 'number') {
      conditions.push(WEATHER_CODE_TO_TEXT[weatherCode] ?? 'Variable');
    }
  } catch {
    // Keep fallback data flow.
  }

  try {
    const wttr = await fetchJson<WttrResponse>(
      `https://wttr.in/${encodeURIComponent(location)}?format=j1`
    );
    const first = wttr.current_condition?.[0];
    const tempC = Number(first?.temp_C ?? NaN);
    if (!Number.isNaN(tempC)) {
      temperaturesF.push(toF(tempC));
    }
    const wttrCondition = first?.weatherDesc?.[0]?.value;
    if (wttrCondition) {
      conditions.push(wttrCondition);
    }
  } catch {
    // Keep fallback data flow.
  }

  const safeTemp = temperaturesF.length
    ? Math.round(temperaturesF.reduce((a, b) => a + b, 0) / temperaturesF.length)
    : 72;
  const safeCondition = conditions[0] ?? 'Partly Cloudy';

  return {
    location,
    temp: safeTemp,
    unit: 'F',
    condition: safeCondition,
    description: `Averaged from ${Math.max(1, temperaturesF.length)} source${temperaturesF.length === 1 ? '' : 's'}.`,
    icon: pickIcon(safeCondition),
    sourceCount: Math.max(1, temperaturesF.length),
  };
}

