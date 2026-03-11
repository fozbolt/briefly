import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearLocalAuthDataForTests,
  getCurrentUserProfile,
  getPreferredDisplayName,
  loginWithEmail,
  logout,
  registerWithEmail,
} from '../services/authService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from '../services/storage';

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
}));

vi.mock('../services/digestService', () => ({
  fetchDigestSignals: serviceMocks.fetchDigestSignals,
  fetchRecommendations: serviceMocks.fetchRecommendations,
  fetchSocialPulse: serviceMocks.fetchSocialPulse,
}));

vi.mock('../services/marketService', () => ({
  fetchMarketSnapshot: serviceMocks.fetchMarketSnapshot,
}));

vi.mock('../services/weatherService', () => ({
  fetchAggregatedWeather: serviceMocks.fetchAggregatedWeather,
}));

vi.mock('../services/integrationService', () => ({
  fetchConnectedEmails: serviceMocks.fetchConnectedEmails,
  fetchUnreadMessages: serviceMocks.fetchUnreadMessages,
}));

vi.mock('../services/taskService', () => ({
  fetchUpcomingTasks: serviceMocks.fetchUpcomingTasks,
}));

vi.mock('../services/morningBriefingService', () => ({
  fetchMorningBriefingData: serviceMocks.fetchMorningBriefingData,
}));

import { buildListenDigest } from '../services/listenService';

function createMemoryAdapter() {
  const map = new Map<string, string>();
  return {
    getItem: async (key: string) => map.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: async (key: string) => {
      map.delete(key);
    },
  };
}

describe('e2e auth + narration flow', () => {
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearLocalAuthDataForTests();

    serviceMocks.fetchDigestSignals.mockResolvedValue([
      { id: 's1', title: 'Signal One', description: 'Signal description', icon: '🧪' },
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
      stocks: [{ name: 'S&P 500', change: '+0.50%', positive: true }],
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
        title: 'Welcome',
        sender: 'Briefly',
        time: 'now',
        preview: 'Preview',
      },
    ]);
    serviceMocks.fetchUnreadMessages.mockResolvedValue([
      {
        id: 'u1',
        platform: 'Slack',
        sender: '#general',
        preview: 'Unread message',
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
      body: 'You have 1 calendar item today. Light traffic on your commute.',
      primaryChipLabel: '1 event today',
      secondaryChipLabel: '18m • Light',
      secondaryChipAction: null,
    });
  });

  afterEach(() => {
    resetStorageAdapterForTests();
    vi.clearAllMocks();
  });

  it('registers Filip, blocks duplicate signup, logs in, and uses Filip in narration', async () => {
    await registerWithEmail({
      fullName: 'Filip Ozbolt',
      email: 'filip@example.com',
      password: 'secret123',
    });

    await expect(
      registerWithEmail({
        fullName: 'Filip Ozbolt',
        email: 'filip@example.com',
        password: 'secret123',
      })
    ).rejects.toMatchObject({ code: 'ACCOUNT_EXISTS' });

    await logout();
    await loginWithEmail({
      email: 'filip@example.com',
      password: 'secret123',
    });

    const sessionUser = await getCurrentUserProfile();
    const displayName = getPreferredDisplayName(sessionUser);
    expect(displayName).toBe('Filip');

    const payload = await buildListenDigest(displayName, ['Ljubljana']);
    expect(payload.script).toMatch(/Good (morning|afternoon|evening), Filip\./);
    expect(payload.script).toContain('That concludes your daily Briefly digest.');
  });
});
