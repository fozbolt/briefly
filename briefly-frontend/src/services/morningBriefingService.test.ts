import { beforeEach, describe, expect, it, vi } from 'vitest';

const serviceMocks = vi.hoisted(() => ({
  fetchPhoneUpcomingTasks: vi.fn(),
  fetchUpcomingTasks: vi.fn(),
  getCommuteRoute: vi.fn(),
  fetchCommuteTrafficSnapshot: vi.fn(),
}));

vi.mock('./phoneIntegrationService', () => ({
  fetchPhoneUpcomingTasks: serviceMocks.fetchPhoneUpcomingTasks,
}));

vi.mock('./taskService', () => ({
  fetchUpcomingTasks: serviceMocks.fetchUpcomingTasks,
}));

vi.mock('./preferencesService', () => ({
  getCommuteRoute: serviceMocks.getCommuteRoute,
}));

vi.mock('./trafficService', () => ({
  fetchCommuteTrafficSnapshot: serviceMocks.fetchCommuteTrafficSnapshot,
}));

import { fetchMorningBriefingData } from './morningBriefingService';

describe('morningBriefingService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('prioritizes literal phone calendar events for the morning briefing', async () => {
    serviceMocks.fetchPhoneUpcomingTasks.mockResolvedValue([
      {
        id: 'calendar:1',
        title: 'Client standup',
        subtitle: 'Team room',
        time: '9:00 AM',
        done: false,
      },
      {
        id: 'calendar:2',
        title: 'Design review',
        subtitle: 'Board room',
        time: '11:00 AM',
        done: false,
      },
    ]);
    serviceMocks.fetchUpcomingTasks.mockResolvedValue([
      {
        id: 'fallback:1',
        title: 'Fallback task',
        subtitle: 'Fallback',
        time: '1:00 PM',
        done: false,
      },
    ]);
    serviceMocks.getCommuteRoute.mockResolvedValue({
      origin: 'Ljubljana',
      destination: 'Kranj',
    });
    serviceMocks.fetchCommuteTrafficSnapshot.mockResolvedValue({
      routeLabel: 'Ljubljana → Kranj',
      summary: 'Light traffic on your commute (24 min).',
      chipLabel: '24m • Light',
      trafficLevel: 'Light traffic',
      source: 'osrm',
      requiresRouteConfiguration: false,
    });

    const data = await fetchMorningBriefingData();

    expect(data.heading).toBe('Ready for your day?');
    expect(data.body).toContain('You have 2 calendar items today.');
    expect(data.body).toContain('Next: Client standup at 9:00 AM.');
    expect(data.body).toContain('Light traffic on your commute (24 min).');
    expect(data.primaryChipLabel).toBe('2 events today');
    expect(data.secondaryChipLabel).toBe('24m • Light');
    expect(data.secondaryChipAction).toBeNull();
  });

  it('prompts route setup when no commute route is configured', async () => {
    serviceMocks.fetchPhoneUpcomingTasks.mockResolvedValue([]);
    serviceMocks.fetchUpcomingTasks.mockResolvedValue([]);
    serviceMocks.getCommuteRoute.mockResolvedValue(null);
    serviceMocks.fetchCommuteTrafficSnapshot.mockResolvedValue({
      routeLabel: '',
      summary: 'Add a commute route in Settings to get live traffic checks.',
      chipLabel: 'Add route',
      trafficLevel: 'Traffic unavailable',
      source: 'none',
      requiresRouteConfiguration: true,
    });

    const data = await fetchMorningBriefingData();

    expect(data.heading).toBe('Plan your day');
    expect(data.primaryChipLabel).toBe('No events');
    expect(data.secondaryChipLabel).toBe('Add route');
    expect(data.secondaryChipAction).toBe('configure-route');
  });
});
