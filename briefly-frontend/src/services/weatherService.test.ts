import { beforeEach, describe, expect, it, vi } from 'vitest';

const serviceMocks = vi.hoisted(() => ({
  fetchJson: vi.fn(),
  aggregateWeatherWithBri: vi.fn(),
}));

vi.mock('./http', () => ({
  fetchJson: serviceMocks.fetchJson,
}));

vi.mock('./chatService', () => ({
  aggregateWeatherWithBri: serviceMocks.aggregateWeatherWithBri,
}));

import { WEATHER_SOURCE_CATALOG, fetchAggregatedWeather } from './weatherService';

describe('weatherService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses at least five free weather sources in the catalog', () => {
    expect(WEATHER_SOURCE_CATALOG.length).toBeGreaterThanOrEqual(5);
  });

  it('returns weather in celsius by default', async () => {
    serviceMocks.fetchJson.mockImplementation(async (url: string) => {
      if (url.includes('open-meteo')) {
        return {
          current: {
            temperature_2m: 20,
            weather_code: 2,
          },
        };
      }
      throw new Error('source unavailable');
    });
    serviceMocks.aggregateWeatherWithBri.mockResolvedValue({
      averageTempC: 20.6,
      condition: 'Cloudy',
    });

    const weather = await fetchAggregatedWeather('London');

    expect(weather.unit).toBe('C');
    expect(weather.temp).toBe(21);
    expect(weather.condition).toBe('Cloudy');
    expect(weather.sourceCount).toBe(3);
    expect(weather.description).toContain('Bri-averaged');
  });

  it('falls back to majority weather condition when Bri is unavailable', async () => {
    serviceMocks.fetchJson.mockImplementation(async (url: string) => {
      if (url.includes('open-meteo') && url.includes('models=ecmwf_ifs04')) {
        return {
          current: {
            temperature_2m: 18,
            weather_code: 63,
          },
        };
      }
      if (url.includes('wttr.in')) {
        return {
          current_condition: [
            {
              temp_C: '20',
              weatherDesc: [{ value: 'Partly Cloudy' }],
            },
          ],
        };
      }
      if (url.includes('met.no')) {
        return {
          properties: {
            timeseries: [
              {
                data: {
                  instant: {
                    details: {
                      air_temperature: 22,
                    },
                  },
                  next_1_hours: {
                    summary: {
                      symbol_code: 'partlycloudy_day',
                    },
                  },
                },
              },
            ],
          },
        };
      }
      throw new Error('source unavailable');
    });
    serviceMocks.aggregateWeatherWithBri.mockResolvedValue(null);

    const weather = await fetchAggregatedWeather('Ljubljana');

    expect(weather.unit).toBe('C');
    expect(weather.temp).toBe(20);
    expect(weather.condition).toBe('Partly Cloudy');
    expect(weather.sourceCount).toBe(3);
    expect(weather.description).toContain('Averaged from 3 sources');
  });

  it('converts to fahrenheit when requested', async () => {
    serviceMocks.fetchJson.mockImplementation(async (url: string) => {
      if (url.includes('open-meteo') && !url.includes('models=')) {
        return {
          current: {
            temperature_2m: 10,
            weather_code: 0,
          },
        };
      }
      throw new Error('source unavailable');
    });
    serviceMocks.aggregateWeatherWithBri.mockResolvedValue({
      averageTempC: 10,
      condition: 'partialy claudy',
    });

    const weather = await fetchAggregatedWeather('Ljubljana', 'F');

    expect(weather.unit).toBe('F');
    expect(weather.temp).toBe(50);
    expect(weather.condition).toBe('Partly Cloudy');
  });
});
