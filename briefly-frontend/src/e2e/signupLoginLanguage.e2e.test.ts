/**
 * SpecFlow-style E2E tests for signup, login, and language consistency.
 *
 * These tests exercise the full auth lifecycle (register → logout → login)
 * combined with language preference handling. They verify that:
 *  - Registration and login work end-to-end with local auth (no 2FA)
 *  - Language preference is respected across the entire app surface
 *  - No device-locale leakage mixes languages on the homepage
 *  - Morning briefing, calendar, and all widgets honour the stored language
 *
 * Run with: npx vitest run src/e2e/signupLoginLanguage.e2e.test.ts
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearLocalAuthDataForTests,
  getCurrentUserProfile,
  loginWithEmail,
  logout,
  registerWithEmail,
} from '../services/authService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from '../services/storage';
import { resolveStartupRoute } from '../navigation/startupRoute';

// ── Service mocks ──────────────────────────────────────────────────────

const serviceMocks = vi.hoisted(() => ({
  fetchPhoneCalendarTasks: vi.fn(),
  getCommuteRoute: vi.fn(),
  fetchCommuteTrafficSnapshot: vi.fn(),
  translateContentValues: vi.fn(),
  fetchDigestSignals: vi.fn(),
  fetchRecommendations: vi.fn(),
  fetchSocialPulse: vi.fn(),
  fetchMarketSnapshot: vi.fn(),
  fetchAggregatedWeather: vi.fn(),
  fetchConnectedEmails: vi.fn(),
  fetchUnreadMessages: vi.fn(),
  fetchUpcomingTasks: vi.fn(),
}));

vi.mock('../services/phoneIntegrationService', () => ({
  fetchPhoneCalendarTasks: serviceMocks.fetchPhoneCalendarTasks,
}));

vi.mock('../services/preferencesService', async (importOriginal) => {
  const original = await importOriginal<typeof import('../services/preferencesService')>();
  return {
    ...original,
    getCommuteRoute: serviceMocks.getCommuteRoute,
  };
});

vi.mock('../services/trafficService', () => ({
  fetchCommuteTrafficSnapshot: serviceMocks.fetchCommuteTrafficSnapshot,
}));

vi.mock('../services/contentTranslationService', () => ({
  translateContentValues: serviceMocks.translateContentValues,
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

// ── Imports that depend on mocks ───────────────────────────────────────

import { setLanguage, getLanguage } from '../services/preferencesService';
import { fetchMorningBriefingData } from '../services/morningBriefingService';

// ── Helpers ────────────────────────────────────────────────────────────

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

const TEST_USER = {
  fullName: 'Test Korisnik',
  email: 'test@briefly.local',
  password: 'lozinka123',
};

function setupDefaultServiceMocks() {
  serviceMocks.fetchPhoneCalendarTasks.mockResolvedValue([]);
  serviceMocks.getCommuteRoute.mockResolvedValue(null);
  serviceMocks.fetchCommuteTrafficSnapshot.mockResolvedValue({
    routeLabel: '',
    summary: 'Traffic data is currently unavailable.',
    chipLabel: 'Add route',
    trafficLevel: 'Traffic unavailable',
    source: 'none',
    requiresRouteConfiguration: true,
  });
  serviceMocks.translateContentValues.mockImplementation(
    async (_language: string, values: string[]) =>
      Object.fromEntries(values.map((value) => [value, value]))
  );
  serviceMocks.fetchUpcomingTasks.mockResolvedValue([]);
}

// ── SpecFlow: Feature – Signup & Login ─────────────────────────────────

describe('Feature: Signup and Login flows', () => {
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearLocalAuthDataForTests();
    setupDefaultServiceMocks();
  });

  afterEach(() => {
    resetStorageAdapterForTests();
    vi.clearAllMocks();
  });

  // Scenario: New user registers and is immediately logged in
  it('Scenario: New user registers and is immediately logged in', async () => {
    // Given the app has no existing accounts
    expect(await resolveStartupRoute()).toBe('InterestsDiscovery');

    // When the user registers with valid credentials
    const result = await registerWithEmail(TEST_USER);

    // Then the user receives an auth token
    expect(result.token).toBeTruthy();
    expect(result.email).toBe(TEST_USER.email);

    // And the session is persisted
    const profile = await getCurrentUserProfile();
    expect(profile?.email).toBe(TEST_USER.email);
    expect(profile?.fullName).toBe(TEST_USER.fullName);

    // And the startup route is MainTabs
    expect(await resolveStartupRoute()).toBe('MainTabs');
  });

  // Scenario: Duplicate registration is rejected
  it('Scenario: Duplicate registration is rejected', async () => {
    // Given a user is already registered
    await registerWithEmail(TEST_USER);

    // When the same email tries to register again
    // Then the registration is rejected with ACCOUNT_EXISTS
    await expect(registerWithEmail(TEST_USER)).rejects.toMatchObject({
      code: 'ACCOUNT_EXISTS',
    });
  });

  // Scenario: User logs out and logs back in
  it('Scenario: User logs out and logs back in', async () => {
    // Given a registered and logged-in user
    await registerWithEmail(TEST_USER);
    expect(await getCurrentUserProfile()).not.toBeNull();

    // When the user logs out
    await logout();

    // Then the session is cleared
    expect(await getCurrentUserProfile()).toBeNull();
    expect(await resolveStartupRoute()).toBe('InterestsDiscovery');

    // When the user logs back in with correct credentials
    const result = await loginWithEmail({
      email: TEST_USER.email,
      password: TEST_USER.password,
    });

    // Then a new session is created
    expect(result.token).toBeTruthy();
    const profile = await getCurrentUserProfile();
    expect(profile?.email).toBe(TEST_USER.email);
    expect(await resolveStartupRoute()).toBe('MainTabs');
  });

  // Scenario: Login with wrong password is rejected
  it('Scenario: Login with wrong password is rejected', async () => {
    // Given a registered user
    await registerWithEmail(TEST_USER);
    await logout();

    // When the user tries to log in with a wrong password
    // Then the login is rejected with INVALID_CREDENTIALS
    await expect(
      loginWithEmail({ email: TEST_USER.email, password: 'kriva-lozinka' })
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });

  // Scenario: Login with nonexistent account is rejected
  it('Scenario: Login with nonexistent account is rejected', async () => {
    // When a nonexistent user tries to log in
    // Then the login is rejected with ACCOUNT_NOT_FOUND
    await expect(
      loginWithEmail({ email: 'nema@briefly.local', password: 'whatever1' })
    ).rejects.toMatchObject({ code: 'ACCOUNT_NOT_FOUND' });
  });
});

// ── SpecFlow: Feature – Language consistency across app ─────────────────

describe('Feature: Language consistency after login', () => {
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearLocalAuthDataForTests();
    setupDefaultServiceMocks();
  });

  afterEach(() => {
    resetStorageAdapterForTests();
    vi.clearAllMocks();
  });

  // Scenario: User sets language to Croatian – morning briefing is fully Croatian
  it('Scenario: Croatian language produces fully Croatian morning briefing (no English leakage)', async () => {
    // Given a registered and logged-in user
    await registerWithEmail(TEST_USER);

    // And the user sets their language to Croatian
    await setLanguage('hr');
    expect(await getLanguage()).toBe('hr');

    // And there are no calendar events
    serviceMocks.fetchPhoneCalendarTasks.mockResolvedValue([]);

    // When the morning briefing is fetched
    const briefing = await fetchMorningBriefingData();

    // Then the heading is in Croatian
    expect(briefing.heading).toBe('Planirajte svoj dan');

    // And the body is in Croatian with no English fragments
    expect(briefing.body).toContain('Vaš kalendar je danas slobodan.');
    expect(briefing.body).not.toContain('Your calendar is clear');
    expect(briefing.body).not.toContain('Plan your day');

    // And the chip label is in Croatian
    expect(briefing.primaryChipLabel).toBe('Nema događaja');
  });

  // Scenario: User sets language to English – morning briefing is fully English
  it('Scenario: English language produces fully English morning briefing (no Croatian leakage)', async () => {
    // Given a registered and logged-in user
    await registerWithEmail(TEST_USER);

    // And the user sets their language to English
    await setLanguage('en');
    expect(await getLanguage()).toBe('en');

    // And there are no calendar events
    serviceMocks.fetchPhoneCalendarTasks.mockResolvedValue([]);

    // When the morning briefing is fetched
    const briefing = await fetchMorningBriefingData();

    // Then the heading is in English
    expect(briefing.heading).toBe('Plan your day');

    // And the body is in English with no Croatian fragments
    expect(briefing.body).toContain('Your calendar is clear today.');
    expect(briefing.body).not.toContain('Vaš kalendar');
    expect(briefing.body).not.toContain('Planirajte');

    // And the chip label is in English
    expect(briefing.primaryChipLabel).toBe('No events');
  });

  // Scenario: Croatian briefing with today's calendar events
  it('Scenario: Croatian briefing with multiple today events lists all of them', async () => {
    // Given a registered user with Croatian language
    await registerWithEmail(TEST_USER);
    await setLanguage('hr');

    // And there are two calendar events today
    const today = new Date();
    const morning = new Date(today);
    morning.setHours(9, 0, 0, 0);
    const afternoon = new Date(today);
    afternoon.setHours(14, 0, 0, 0);

    serviceMocks.fetchPhoneCalendarTasks.mockResolvedValue([
      {
        id: 'calendar:1',
        title: 'Standup',
        subtitle: 'Ured',
        time: '09:00',
        done: false,
        dueAt: morning.toISOString(),
      },
      {
        id: 'calendar:2',
        title: 'Dizajn pregled',
        subtitle: 'Soba 2',
        time: '14:00',
        done: false,
        dueAt: afternoon.toISOString(),
      },
    ]);

    // When the morning briefing is fetched
    const briefing = await fetchMorningBriefingData();

    // Then both events are listed
    expect(briefing.body).toContain('Standup');
    expect(briefing.body).toContain('Dizajn pregled');
    expect(briefing.body).toContain('2 stavke u kalendaru danas');

    // And heading is in Croatian
    expect(briefing.heading).toBe('Spremni za dan?');

    // And no English fragments leak through
    expect(briefing.body).not.toContain('You have');
    expect(briefing.body).not.toContain('Today:');
    expect(briefing.heading).not.toBe('Ready for your day?');
  });

  // Scenario: English briefing with today's calendar events
  it('Scenario: English briefing with multiple today events lists all of them', async () => {
    // Given a registered user with English language
    await registerWithEmail(TEST_USER);
    await setLanguage('en');

    // And there are two calendar events today
    const today = new Date();
    const morning = new Date(today);
    morning.setHours(9, 0, 0, 0);
    const afternoon = new Date(today);
    afternoon.setHours(14, 0, 0, 0);

    serviceMocks.fetchPhoneCalendarTasks.mockResolvedValue([
      {
        id: 'calendar:1',
        title: 'Standup',
        subtitle: 'Office',
        time: '9:00 AM',
        done: false,
        dueAt: morning.toISOString(),
      },
      {
        id: 'calendar:2',
        title: 'Design review',
        subtitle: 'Room 2',
        time: '2:00 PM',
        done: false,
        dueAt: afternoon.toISOString(),
      },
    ]);

    // When the morning briefing is fetched
    const briefing = await fetchMorningBriefingData();

    // Then both events are listed
    expect(briefing.body).toContain('Standup');
    expect(briefing.body).toContain('Design review');
    expect(briefing.body).toContain('2 calendar items today');

    // And heading is in English
    expect(briefing.heading).toBe('Ready for your day?');

    // And no Croatian fragments leak through
    expect(briefing.body).not.toContain('Imate');
    expect(briefing.body).not.toContain('Danas:');
  });

  // Scenario: Language preference survives logout/login cycle
  it('Scenario: Language preference survives logout and re-login', async () => {
    // Given a user registered with Croatian language
    await registerWithEmail(TEST_USER);
    await setLanguage('hr');

    // When the user logs out
    await logout();

    // And logs back in
    await loginWithEmail({
      email: TEST_USER.email,
      password: TEST_USER.password,
    });

    // Then the language preference is still Croatian
    const lang = await getLanguage();
    expect(lang).toBe('hr');

    // And the briefing is still in Croatian
    const briefing = await fetchMorningBriefingData();
    expect(briefing.heading).toBe('Planirajte svoj dan');
    expect(briefing.body).toContain('Vaš kalendar je danas slobodan.');
  });

  // Scenario: Fallback to English when no language preference is set
  it('Scenario: Defaults to English when no language preference is stored', async () => {
    // Given a freshly registered user who never set a language
    await registerWithEmail(TEST_USER);
    // Note: no setLanguage() call — simulates user who skipped language setup

    // When the morning briefing is fetched
    const briefing = await fetchMorningBriefingData();

    // Then the briefing defaults to English (not device locale)
    expect(briefing.heading).toBe('Plan your day');
    expect(briefing.primaryChipLabel).toBe('No events');
  });

  // Scenario: Traffic summary is localized with the calendar
  it('Scenario: Traffic summary is localized alongside calendar in Croatian', async () => {
    // Given a registered user with Croatian language and a commute route
    await registerWithEmail(TEST_USER);
    await setLanguage('hr');

    serviceMocks.getCommuteRoute.mockResolvedValue({
      origin: 'Zagreb',
      destination: 'Split',
    });
    serviceMocks.fetchCommuteTrafficSnapshot.mockResolvedValue({
      routeLabel: 'Zagreb → Split',
      summary: 'Estimated drive time on your commute (42 min).',
      chipLabel: '42m • Estimate',
      trafficLevel: 'Estimated drive time',
      source: 'osrm',
      requiresRouteConfiguration: false,
    });

    // When the morning briefing is fetched
    const briefing = await fetchMorningBriefingData();

    // Then the traffic summary is in Croatian
    expect(briefing.body).toContain('Procijenjeno vrijeme vožnje na vašoj ruti (42 min).');
    expect(briefing.body).not.toContain('Estimated drive time on your commute');
  });
});
