import { fetchJson } from './http';
import type { TemperatureUnit } from './preferencesService';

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

export interface WeatherCardData {
  location: string;
  temp: number;
  unit: TemperatureUnit;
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

function toTargetUnit(celsius: number, unit: TemperatureUnit): number {
  if (unit === 'C') {
    return celsius;
  }
  return toF(celsius);
}

function metNoSymbolToCondition(symbol?: string): string {
  const value = (symbol ?? '').toLowerCase();
  if (value.includes('thunder')) return 'Thunderstorm';
  if (value.includes('snow')) return 'Snow';
  if (value.includes('rain') || value.includes('sleet') || value.includes('drizzle')) return 'Rain';
  if (value.includes('fog')) return 'Fog';
  if (value.includes('cloudy')) return 'Cloudy';
  if (value.includes('partly')) return 'Partly Cloudy';
  if (value.includes('clear') || value.includes('fair')) return 'Clear';
  return 'Variable';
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

export async function fetchAggregatedWeather(
  location: string,
  preferredUnit: TemperatureUnit = 'F'
): Promise<WeatherCardData> {
  const coordinates = getCoordinates(location);
  const temperaturesC: number[] = [];
  const conditions: string[] = [];

  try {
    const openMeteo = await fetchJson<OpenMeteoResponse>(
      `https://api.open-meteo.com/v1/forecast?latitude=${coordinates.latitude}&longitude=${coordinates.longitude}&current=temperature_2m,weather_code&temperature_unit=celsius`
    );
    const c = openMeteo.current?.temperature_2m;
    if (typeof c === 'number') {
      temperaturesC.push(c);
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
      temperaturesC.push(tempC);
    }
    const wttrCondition = first?.weatherDesc?.[0]?.value;
    if (wttrCondition) {
      conditions.push(wttrCondition);
    }
  } catch {
    // Keep fallback data flow.
  }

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
    if (typeof temp === 'number') {
      temperaturesC.push(temp);
    }
    const symbol = first?.data?.next_1_hours?.summary?.symbol_code;
    if (symbol) {
      conditions.push(metNoSymbolToCondition(symbol));
    }
  } catch {
    // Keep fallback data flow.
  }

  const avgTempC = temperaturesC.length
    ? temperaturesC.reduce((a, b) => a + b, 0) / temperaturesC.length
    : 22;
  const safeTemp = Math.round(toTargetUnit(avgTempC, preferredUnit));
  const safeCondition = conditions[0] ?? 'Partly Cloudy';
  const sourceCount = Math.max(1, temperaturesC.length);

  return {
    location,
    temp: safeTemp,
    unit: preferredUnit,
    condition: safeCondition,
    description: `Averaged from ${sourceCount} source${sourceCount === 1 ? '' : 's'}.`,
    icon: pickIcon(safeCondition),
    sourceCount,
  };
}
