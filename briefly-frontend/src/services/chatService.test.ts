import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGINAL_ENV = { ...process.env };

describe('chatService.sendBriMessage', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
    process.env = { ...ORIGINAL_ENV };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it('returns free-model output when the free endpoint succeeds', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => 'Assistant: Hello from model.',
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const postJsonMock = vi.fn();
    vi.doMock('./http', () => ({ postJson: postJsonMock }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('Hello');

    expect(reply).toBe('Hello from model.');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const calledUrl = String(fetchMock.mock.calls[0][0]);
    expect(calledUrl).toContain('text.pollinations.ai');
    expect(decodeURIComponent(calledUrl)).toContain('User: Hello');
    expect(postJsonMock).not.toHaveBeenCalled();
  });

  it('falls back to backend when free endpoint fails', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.example.com';

    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      text: async () => '',
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const postJsonMock = vi.fn().mockResolvedValue({
      message: 'Backend response',
    });
    vi.doMock('./http', () => ({ postJson: postJsonMock }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('How are you?');

    expect(reply).toBe('Backend response');
    expect(postJsonMock).toHaveBeenCalledWith(
      'https://api.example.com/chat/bri',
      { message: 'How are you?' }
    );
  });

  it('returns deterministic local fallback when model and backend fail', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.example.com';

    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    global.fetch = fetchMock as unknown as typeof fetch;

    const postJsonMock = vi.fn().mockRejectedValue(new Error('backend down'));
    vi.doMock('./http', () => ({ postJson: postJsonMock }));
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('Test');

    expect(reply).toBe(
      'I can help with coding, writing, planning, learning, and daily decisions. Ask me anything.'
    );
  });

  it('returns guidance for an empty message', async () => {
    global.fetch = vi.fn() as unknown as typeof fetch;
    vi.doMock('./http', () => ({ postJson: vi.fn() }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('   ');

    expect(reply).toBe('Send any question and I will answer it.');
  });
});

describe('chatService.aggregateWeatherWithBri', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
    process.env = { ...ORIGINAL_ENV };
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it('parses strict JSON weather aggregate from free model', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => '{"averageTempC": 19.3, "condition": "Partly Cloudy"}',
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    vi.doMock('./http', () => ({ postJson: vi.fn() }));

    const { aggregateWeatherWithBri } = await import('./chatService');
    const result = await aggregateWeatherWithBri('Ljubljana', [
      { source: 'open-meteo', tempC: 18, condition: 'Rain' },
      { source: 'wttr.in', tempC: 20, condition: 'Partly Cloudy' },
      { source: 'met.no', tempC: 20, condition: 'Partly Cloudy' },
    ]);

    expect(result).toEqual({
      averageTempC: 19.3,
      condition: 'Partly Cloudy',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns null for invalid model output', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => 'not-json',
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    vi.doMock('./http', () => ({ postJson: vi.fn() }));

    const { aggregateWeatherWithBri } = await import('./chatService');
    const result = await aggregateWeatherWithBri('London', [
      { source: 'open-meteo', tempC: 12, condition: 'Cloudy' },
    ]);

    expect(result).toBeNull();
  });
});
