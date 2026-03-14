import { beforeEach, describe, expect, it, vi } from 'vitest';

const serviceMocks = vi.hoisted(() => ({
  fetchPhoneCalendarTasks: vi.fn(),
  getCommuteRoute: vi.fn(),
  fetchCommuteTrafficSnapshot: vi.fn(),
}));

vi.mock('./phoneIntegrationService', () => ({
  fetchPhoneCalendarTasks: serviceMocks.fetchPhoneCalendarTasks,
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
    const today = new Date();
    const morningEvent = new Date(today);
    morningEvent.setHours(9, 0, 0, 0);
    const lateMorningEvent = new Date(today);
    lateMorningEvent.setHours(11, 0, 0, 0);

    serviceMocks.fetchPhoneCalendarTasks.mockResolvedValue([
      {
        id: 'calendar:1',
        title: 'Client standup',
        subtitle: 'Team room',
        time: '9:00 AM',
        done: false,
        dueAt: morningEvent.toISOString(),
      },
      {
        id: 'calendar:2',
        title: 'Design review',
        subtitle: 'Board room',
        time: '11:00 AM',
        done: false,
        dueAt: lateMorningEvent.toISOString(),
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
    expect(data.body).toContain('Next: Client standup on');
    expect(data.body).toContain('Light traffic on your commute (24 min).');
    expect(data.primaryChipLabel).toBe('2 events today');
    expect(data.secondaryChipLabel).toBe('24m • Light');
    expect(data.secondaryChipAction).toBeNull();
  });

  it('prompts route setup when no commute route is configured', async () => {
    serviceMocks.fetchPhoneCalendarTasks.mockResolvedValue([]);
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

  it('keeps the calendar clear message when there are no events today but a future event exists', async () => {
    serviceMocks.fetchPhoneCalendarTasks.mockResolvedValue([
      {
        id: 'calendar:future',
        title: 'Future workshop',
        subtitle: 'Planning room',
        time: '3:00 PM',
        done: false,
        dueAt: '2099-03-11T15:00:00.000Z',
      },
    ]);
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
    expect(data.body).toContain('Your calendar is clear today.');
    expect(data.body).toContain('Next: Future workshop on');
    expect(data.primaryChipLabel).toBe('No events');
  });
});
