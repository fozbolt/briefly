import { beforeEach, describe, expect, it, vi } from 'vitest';

const serviceMocks = vi.hoisted(() => ({
  fetchDigestSignals: vi.fn(),
  fetchRecommendations: vi.fn(),
  fetchSocialPulse: vi.fn(),
  fetchMarketSnapshot: vi.fn(),
  fetchAggregatedWeather: vi.fn(),
  fetchConnectedEmails: vi.fn(),
  fetchUnreadMessages: vi.fn(),
  fetchUpcomingTasks: vi.fn(),
  fetchMorningBriefingData: vi.fn(),
  translateContentValues: vi.fn(),
}));

vi.mock('./contentTranslationService', () => ({
  translateContentValues: serviceMocks.translateContentValues,
}));

vi.mock('./digestService', () => ({
  fetchDigestSignals: serviceMocks.fetchDigestSignals,
  fetchRecommendations: serviceMocks.fetchRecommendations,
  fetchSocialPulse: serviceMocks.fetchSocialPulse,
}));

vi.mock('./marketService', () => ({
  fetchMarketSnapshot: serviceMocks.fetchMarketSnapshot,
}));

vi.mock('./weatherService', () => ({
  fetchAggregatedWeather: serviceMocks.fetchAggregatedWeather,
}));

vi.mock('./integrationService', () => ({
  fetchConnectedEmails: serviceMocks.fetchConnectedEmails,
  fetchUnreadMessages: serviceMocks.fetchUnreadMessages,
}));

vi.mock('./taskService', () => ({
  fetchUpcomingTasks: serviceMocks.fetchUpcomingTasks,
}));

vi.mock('./morningBriefingService', () => ({
  fetchMorningBriefingData: serviceMocks.fetchMorningBriefingData,
}));

import { buildListenDigest } from './listenService';

describe('listenService.buildListenDigest', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mock translation: return identity map (original → original) so content passes through unchanged
    serviceMocks.translateContentValues.mockImplementation(
      async (_lang: string, values: string[]) => {
        const map: Record<string, string> = {};
        for (const v of values) map[v] = v;
        return map;
      },
    );

    serviceMocks.fetchDigestSignals.mockResolvedValue([
      { id: 's1', title: 'Signal One', description: 'Signal description', icon: '🧪' },
      { id: 's2', title: 'Signal Two', description: 'Another signal', icon: '🌍' },
    ]);
    serviceMocks.fetchRecommendations.mockResolvedValue([
      { id: 'r1', title: 'Rec One', subtitle: 'Do this first', interest: 'TECH' },
    ]);
    serviceMocks.fetchSocialPulse.mockResolvedValue({
      twitter: { text: '"Tweet text"', author: '@twitter', time: '2m ago' },
      linkedin: { text: '"LinkedIn text"', author: 'LinkedIn User', time: '5m ago' },
    });
    serviceMocks.fetchMarketSnapshot.mockResolvedValue({
      total: '$1000',
      change: '+1.20%',
      stocks: [
        { name: 'S&P 500', change: '+0.50%', positive: true },
        { name: 'BTC/USD', change: '+2.00%', positive: true },
      ],
    });
    serviceMocks.fetchAggregatedWeather.mockImplementation(async (location: string) => ({
      location,
      temp: 72,
      unit: 'F',
      condition: 'Clear',
      description: 'Averaged from 2 sources.',
      icon: '☀️',
      sourceCount: 2,
    }));
    serviceMocks.fetchConnectedEmails.mockResolvedValue([
      {
        id: 'e1',
        title: 'Inbox item',
        sender: 'Alex',
        time: '2m ago',
        preview: 'Email preview',
      },
    ]);
    serviceMocks.fetchUnreadMessages.mockResolvedValue([
      {
        id: 'u1',
        platform: 'Slack',
        sender: '#general',
        preview: 'Unread message preview',
        time: 'now',
        unreadCount: 1,
      },
    ]);
    serviceMocks.fetchUpcomingTasks.mockResolvedValue([
      {
        id: 't1',
        title: 'Task One',
        subtitle: 'Task subtitle',
        time: '9:00 AM',
        done: false,
      },
    ]);
    serviceMocks.fetchMorningBriefingData.mockResolvedValue({
      heading: 'Ready for your day?',
      body: 'You have 2 calendar items today. Light traffic on your commute.',
      primaryChipLabel: '2 events today',
      secondaryChipLabel: '24m • Light',
      secondaryChipAction: null,
    });
  });

  it('builds a narration script containing all major home digest sections', async () => {
    const result = await buildListenDigest('Alex', ['Ljubljana', 'London']);

    expect(result.script).toMatch(/Good (morning|afternoon|evening), Alex\./);
    expect(result.script).toContain('In Ljubljana');
    expect(result.script).toContain('In London');
    expect(result.script).toContain('Upcoming tasks.');
    expect(result.script).toContain('Email summaries.');
    expect(result.script).toContain('Unread messages.');
    expect(result.script).toContain('Top signals.');
    expect(result.script).toContain('Finance update.');
    expect(result.script).toContain('Social apps.');
    expect(result.script).toContain('Recommended for you.');
    expect(result.script).toContain('That concludes your daily Briefly digest.');
    expect(result.sections).toHaveLength(4);
    expect(result.estimatedDurationSec).toBeGreaterThanOrEqual(45);
  });

  it('calls dependent services with expected arguments and emits valid section durations', async () => {
    const result = await buildListenDigest('Alex', ['Ljubljana', 'London', 'Tokyo']);

    expect(serviceMocks.fetchDigestSignals).toHaveBeenCalledWith('Digest');
    expect(serviceMocks.fetchAggregatedWeather).toHaveBeenCalledTimes(3);
    expect(serviceMocks.fetchAggregatedWeather).toHaveBeenCalledWith('Ljubljana');
    expect(serviceMocks.fetchAggregatedWeather).toHaveBeenCalledWith('London');
    expect(serviceMocks.fetchAggregatedWeather).toHaveBeenCalledWith('Tokyo');

    for (const section of result.sections) {
      expect(section.duration).toMatch(/^\d+:\d{2}$/);
      expect(section.status).toBe('Included');
    }
  });

  it('builds Croatian narration wrappers when the selected language is hr', async () => {
    const result = await buildListenDigest('Alex', ['Ljubljana'], 'hr');

    expect(result.script).toMatch(/Dobro jutro|Dobar dan|Dobra večer/);
    expect(result.script).toContain('Danas je');
    expect(result.script).toContain('Vremenska prognoza.');
    expect(result.script).toContain('Jutarnji pregled.');
    expect(result.script).toContain('Nadolazeći zadaci.');
    expect(result.script).toContain('Sažeci e-pošte.');
    expect(result.script).toContain('Nepročitane poruke.');
    expect(result.script).toContain('To je vaš današnji Briefly pregled.');
  });
});
