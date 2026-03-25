import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGINAL_ENV = { ...process.env };

function mockContextDependencies() {
  vi.doMock('./authService', () => ({
    getCurrentAuthToken: vi.fn().mockResolvedValue(null),
    getCurrentUserProfile: vi.fn().mockResolvedValue({
      id: 'u1',
      email: 'user@test.com',
      fullName: 'Test User',
    }),
    getPreferredDisplayName: vi.fn().mockReturnValue('Test'),
  }));
  vi.doMock('./preferencesService', () => ({
    getWeatherLocations: vi.fn().mockResolvedValue([]),
    getSelectedPortfolioSymbols: vi.fn().mockResolvedValue([]),
    getTemperatureUnit: vi.fn().mockResolvedValue('C'),
    getCommuteRoute: vi.fn().mockResolvedValue(null),
    getDigestSchedule: vi.fn().mockResolvedValue([]),
    getLanguage: vi.fn().mockResolvedValue('en'),
    getNewsCategoryPreferences: vi.fn().mockResolvedValue([]),
    getFocusAreaSelections: vi.fn().mockResolvedValue({
      selectedAreaIds: [],
      selectedSubcategoryIds: [],
    }),
    getQuoteFactPreferences: vi.fn().mockResolvedValue({
      quoteCategories: [],
      factCategories: [],
      quotesPerDay: 0,
      factsPerDay: 0,
    }),
    getSocialPulsePreferences: vi.fn().mockResolvedValue({
      twitterCount: 0,
      linkedinCount: 0,
    }),
    getWidgetLayoutPreferences: vi.fn().mockResolvedValue({}),
    setTemperatureUnit: vi.fn(),
    setCommuteRoute: vi.fn(),
    setWeatherLocations: vi.fn(),
  }));
  vi.doMock('./integrationService', () => ({
    fetchConnectedEmails: vi.fn().mockResolvedValue([]),
    fetchUnreadMessages: vi.fn().mockResolvedValue([]),
    getIntegrationConnections: vi.fn().mockResolvedValue({
      gmail: { connected: false },
      outlook: { connected: false },
      slack: { connected: false },
      messenger: { connected: false },
    }),
  }));
  vi.doMock('./weatherService', () => ({
    fetchAggregatedWeather: vi.fn(),
  }));
  vi.doMock('./digestService', () => ({
    fetchDigestSignals: vi.fn().mockResolvedValue([]),
    fetchRecommendations: vi.fn().mockResolvedValue([]),
    fetchSocialPulse: vi.fn().mockResolvedValue({
      twitter: { text: 't', author: '@t', time: 'now' },
      linkedin: { text: 'l', author: '@l', time: 'now' },
      twitterItems: [],
      linkedinItems: [],
    }),
  }));
  vi.doMock('./taskService', () => ({
    fetchUpcomingTasks: vi.fn().mockResolvedValue([]),
  }));
  vi.doMock('./wisdomFactService', () => ({
    fetchDailyWisdom: vi.fn().mockResolvedValue({
      quote: 'Q',
      author: 'A',
      category: 'C',
    }),
    fetchRandomFact: vi.fn().mockResolvedValue({
      title: 'F',
      body: 'B',
      icon: 'i',
    }),
  }));
  vi.doMock('./learningService', () => ({
    fetchFocusDrivenContent: vi.fn().mockResolvedValue({
      book: { title: 'Book', readTime: '4', image: 'img' },
      careerTip: { title: 'Career', readTime: '3', tag: 'TIP' },
    }),
  }));
  vi.doMock('./marketService', () => ({
    fetchMarketSnapshot: vi.fn().mockResolvedValue({
      total: 'Market total',
      change: '+1.0%',
      stocks: [{ name: 'S&P 500', change: '+1.0%', positive: true }],
    }),
  }));
}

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
    mockContextDependencies();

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
    vi.doMock('./authService', () => ({
      getCurrentAuthToken: vi.fn().mockResolvedValue(null),
      getCurrentUserProfile: vi.fn().mockResolvedValue({
        id: 'u1',
        email: 'user@test.com',
        fullName: 'Test User',
      }),
      getPreferredDisplayName: vi.fn().mockReturnValue('Test'),
    }));
    vi.doMock('./preferencesService', () => ({
      getWeatherLocations: vi.fn().mockResolvedValue([]),
      getSelectedPortfolioSymbols: vi.fn().mockResolvedValue([]),
      getTemperatureUnit: vi.fn().mockResolvedValue('C'),
      getCommuteRoute: vi.fn().mockResolvedValue(null),
      getDigestSchedule: vi.fn().mockResolvedValue([]),
      getLanguage: vi.fn().mockResolvedValue('en'),
      getNewsCategoryPreferences: vi.fn().mockResolvedValue([]),
      getFocusAreaSelections: vi.fn().mockResolvedValue({
        selectedAreaIds: [],
        selectedSubcategoryIds: [],
      }),
      getQuoteFactPreferences: vi.fn().mockResolvedValue({
        quoteCategories: [],
        factCategories: [],
        quotesPerDay: 0,
        factsPerDay: 0,
      }),
      getSocialPulsePreferences: vi.fn().mockResolvedValue({
        twitterCount: 0,
        linkedinCount: 0,
      }),
      getWidgetLayoutPreferences: vi.fn().mockResolvedValue({}),
      setTemperatureUnit: vi.fn(),
      setCommuteRoute: vi.fn(),
      setWeatherLocations: vi.fn(),
    }));
    vi.doMock('./integrationService', () => ({
      fetchConnectedEmails: vi.fn().mockResolvedValue([]),
      fetchUnreadMessages: vi.fn().mockResolvedValue([]),
      getIntegrationConnections: vi.fn().mockResolvedValue({
        gmail: { connected: false },
        outlook: { connected: false },
        slack: { connected: false },
        messenger: { connected: false },
      }),
    }));
    vi.doMock('./weatherService', () => ({
      fetchAggregatedWeather: vi.fn(),
    }));
    vi.doMock('./digestService', () => ({
      fetchDigestSignals: vi.fn().mockResolvedValue([]),
      fetchRecommendations: vi.fn().mockResolvedValue([]),
      fetchSocialPulse: vi.fn().mockResolvedValue({
        twitter: { text: 't', author: '@t', time: 'now' },
        linkedin: { text: 'l', author: '@l', time: 'now' },
        twitterItems: [],
        linkedinItems: [],
      }),
    }));
    vi.doMock('./taskService', () => ({
      fetchUpcomingTasks: vi.fn().mockResolvedValue([]),
    }));
    vi.doMock('./wisdomFactService', () => ({
      fetchDailyWisdom: vi.fn().mockResolvedValue({ quote: 'Q', author: 'A', category: 'C' }),
      fetchRandomFact: vi.fn().mockResolvedValue({ title: 'F', body: 'B', icon: 'i' }),
    }));
    vi.doMock('./learningService', () => ({
      fetchFocusDrivenContent: vi.fn().mockResolvedValue({
        book: { title: 'Book', readTime: '4', image: 'img' },
        careerTip: { title: 'Career', readTime: '3', tag: 'TIP' },
      }),
    }));
    vi.doMock('./marketService', () => ({
      fetchMarketSnapshot: vi.fn().mockResolvedValue({
        total: 'Market total',
        change: '+1.0%',
        stocks: [{ name: 'S&P 500', change: '+1.0%', positive: true }],
      }),
    }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('How are you?');

    expect(reply).toBe('Backend response');
    expect(postJsonMock).toHaveBeenCalledWith(
      'https://api.example.com/chat/bri',
      expect.objectContaining({
        message: 'How are you?',
        history: [],
        context: expect.objectContaining({
          userName: 'Test',
          weather: [],
          signals: [],
          tasks: [],
          digestTab: 'Digest',
          finance: expect.objectContaining({
            total: 'Market total',
            change: '+1.0%',
          }),
          recommendations: [],
          emailSummaries: [],
          unreadMessages: [],
          wisdom: expect.objectContaining({
            quote: 'Q',
            author: 'A',
          }),
          fact: expect.objectContaining({
            title: 'F',
            body: 'B',
          }),
          learning: expect.objectContaining({
            bookTitle: 'Book',
            careerTipTitle: 'Career',
          }),
          settings: expect.objectContaining({
            language: 'en',
            temperatureUnit: 'C',
            weatherLocations: [],
            commuteRouteConfigured: false,
            digestSchedule: [],
            integrations: {
              gmail: false,
              outlook: false,
              slack: false,
              messenger: false,
            },
            activeNewsCategories: [],
            focusAreas: [],
            focusSubcategories: [],
            quoteCategories: [],
            factCategories: [],
            quoteCount: 0,
            factCount: 0,
            portfolioSymbols: [],
            socialPulseCounts: {
              twitter: 0,
              linkedin: 0,
            },
            enabledWidgets: [],
          }),
        }),
      }),
      { headers: undefined }
    );
  });

  it('prefers backend before free model when authenticated', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.example.com';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => 'Assistant: fallback model',
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const postJsonMock = vi.fn().mockResolvedValue({
      message: 'Backend first',
    });
    vi.doMock('./http', () => ({ postJson: postJsonMock }));
    vi.doMock('./authService', () => ({
      getCurrentAuthToken: vi.fn().mockResolvedValue('token-123'),
      getCurrentUserProfile: vi.fn().mockResolvedValue({
        id: 'u1',
        email: 'user@test.com',
        fullName: 'Test User',
      }),
      getPreferredDisplayName: vi.fn().mockReturnValue('Test'),
    }));
    vi.doMock('./preferencesService', () => ({
      getWeatherLocations: vi.fn().mockResolvedValue([]),
      getSelectedPortfolioSymbols: vi.fn().mockResolvedValue([]),
      getTemperatureUnit: vi.fn().mockResolvedValue('C'),
      getCommuteRoute: vi.fn().mockResolvedValue(null),
      getDigestSchedule: vi.fn().mockResolvedValue([]),
      getLanguage: vi.fn().mockResolvedValue('en'),
      getNewsCategoryPreferences: vi.fn().mockResolvedValue([]),
      getFocusAreaSelections: vi.fn().mockResolvedValue({
        selectedAreaIds: [],
        selectedSubcategoryIds: [],
      }),
      getQuoteFactPreferences: vi.fn().mockResolvedValue({
        quoteCategories: [],
        factCategories: [],
        quotesPerDay: 0,
        factsPerDay: 0,
      }),
      getSocialPulsePreferences: vi.fn().mockResolvedValue({
        twitterCount: 0,
        linkedinCount: 0,
      }),
      getWidgetLayoutPreferences: vi.fn().mockResolvedValue({}),
      setTemperatureUnit: vi.fn(),
      setCommuteRoute: vi.fn(),
      setWeatherLocations: vi.fn(),
    }));
    vi.doMock('./integrationService', () => ({
      fetchConnectedEmails: vi.fn().mockResolvedValue([]),
      fetchUnreadMessages: vi.fn().mockResolvedValue([]),
      getIntegrationConnections: vi.fn().mockResolvedValue({
        gmail: { connected: false },
        outlook: { connected: false },
        slack: { connected: false },
        messenger: { connected: false },
      }),
    }));
    vi.doMock('./weatherService', () => ({
      fetchAggregatedWeather: vi.fn(),
    }));
    vi.doMock('./digestService', () => ({
      fetchDigestSignals: vi.fn().mockResolvedValue([]),
      fetchRecommendations: vi.fn().mockResolvedValue([]),
      fetchSocialPulse: vi.fn().mockResolvedValue({
        twitter: { text: 't', author: '@t', time: 'now' },
        linkedin: { text: 'l', author: '@l', time: 'now' },
        twitterItems: [],
        linkedinItems: [],
      }),
    }));
    vi.doMock('./taskService', () => ({
      fetchUpcomingTasks: vi.fn().mockResolvedValue([]),
    }));
    vi.doMock('./wisdomFactService', () => ({
      fetchDailyWisdom: vi.fn().mockResolvedValue({ quote: 'Q', author: 'A', category: 'C' }),
      fetchRandomFact: vi.fn().mockResolvedValue({ title: 'F', body: 'B', icon: 'i' }),
    }));
    vi.doMock('./learningService', () => ({
      fetchFocusDrivenContent: vi.fn().mockResolvedValue({
        book: { title: 'Book', readTime: '4', image: 'img' },
        careerTip: { title: 'Career', readTime: '3', tag: 'TIP' },
      }),
    }));
    vi.doMock('./marketService', () => ({
      fetchMarketSnapshot: vi.fn().mockResolvedValue({
        total: 'Market total',
        change: '+1.0%',
        stocks: [{ name: 'S&P 500', change: '+1.0%', positive: true }],
      }),
    }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('hello');

    expect(reply).toBe('Backend first');
    expect(postJsonMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(0);
  });

  it('shows settings summary when asked', async () => {
    global.fetch = vi.fn() as unknown as typeof fetch;
    vi.doMock('./http', () => ({ postJson: vi.fn() }));
    vi.doMock('./preferencesService', () => ({
      getWeatherLocations: vi.fn().mockResolvedValue(['Ljubljana', 'London']),
      getSelectedPortfolioSymbols: vi.fn().mockResolvedValue([]),
      getTemperatureUnit: vi.fn().mockResolvedValue('C'),
      getCommuteRoute: vi.fn().mockResolvedValue({ origin: 'Ljubljana', destination: 'Kranj' }),
      getDigestSchedule: vi.fn().mockResolvedValue([
        { id: '1', name: 'Morning Digest', subtitle: '', icon: '☀️', time: '08:30 AM', enabled: true },
      ]),
      getLanguage: vi.fn().mockResolvedValue('en'),
      getNewsCategoryPreferences: vi.fn().mockResolvedValue([]),
      getFocusAreaSelections: vi.fn().mockResolvedValue({
        selectedAreaIds: [],
        selectedSubcategoryIds: [],
      }),
      getQuoteFactPreferences: vi.fn().mockResolvedValue({
        quoteCategories: [],
        factCategories: [],
        quotesPerDay: 0,
        factsPerDay: 0,
      }),
      getSocialPulsePreferences: vi.fn().mockResolvedValue({
        twitterCount: 0,
        linkedinCount: 0,
      }),
      getWidgetLayoutPreferences: vi.fn().mockResolvedValue({}),
      getUtilitySocialPreferences: vi.fn().mockResolvedValue({
        dailyJobTips: true,
        linkedInNewsletter: false,
        calendarSummaries: true,
        taskAggregator: true,
      }),
      getWidgetOrderPreferences: vi.fn().mockResolvedValue([]),
      getAppTheme: vi.fn().mockResolvedValue('system'),
      setTemperatureUnit: vi.fn(),
      setCommuteRoute: vi.fn(),
      setWeatherLocations: vi.fn(),
      setAppTheme: vi.fn(),
      setDigestSchedule: vi.fn(),
      setNewsCategoryPreferences: vi.fn(),
      setQuoteFactPreferences: vi.fn(),
      setSelectedPortfolioSymbols: vi.fn(),
      setSocialPulsePreferences: vi.fn(),
      setUtilitySocialPreferences: vi.fn(),
      setWidgetLayoutPreferences: vi.fn(),
      setWidgetOrderPreferences: vi.fn(),
    }));
    vi.doMock('./integrationService', () => ({
      fetchConnectedEmails: vi.fn().mockResolvedValue([]),
      fetchUnreadMessages: vi.fn().mockResolvedValue([]),
      getIntegrationConnections: vi.fn().mockResolvedValue({
        gmail: { connected: true },
        outlook: { connected: false },
        slack: { connected: true },
        messenger: { connected: false },
      }),
    }));
    vi.doMock('./authService', () => ({
      getCurrentAuthToken: vi.fn().mockResolvedValue('token-123'),
      getCurrentUserProfile: vi.fn().mockResolvedValue(null),
      getPreferredDisplayName: vi.fn().mockReturnValue('Test'),
      updateCurrentUserProfile: vi.fn(),
    }));
    vi.doMock('./weatherService', () => ({ fetchAggregatedWeather: vi.fn() }));
    vi.doMock('./digestService', () => ({ fetchDigestSignals: vi.fn().mockResolvedValue([]) }));
    vi.doMock('./taskService', () => ({ fetchUpcomingTasks: vi.fn().mockResolvedValue([]) }));
    vi.doMock('../i18n', () => ({
      applyLanguagePreference: vi.fn(),
      APP_LANGUAGE_OPTIONS: ['en', 'hr'],
      LANGUAGE_LABELS: { en: 'English', hr: 'Hrvatski' },
    }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('show my settings');

    expect(reply).toContain('Current settings:');
    expect(reply).toContain('Temperature unit: Celsius');
    expect(reply).toContain('Commute route: Ljubljana -> Kranj');
    expect(reply).toContain('Connected integrations: gmail, slack');
  });

  it('updates temperature unit through allowlisted settings command', async () => {
    global.fetch = vi.fn() as unknown as typeof fetch;
    vi.doMock('./http', () => ({ postJson: vi.fn() }));
    const setTemperatureUnitMock = vi.fn().mockResolvedValue(undefined);
    vi.doMock('./preferencesService', () => ({
      getWeatherLocations: vi.fn().mockResolvedValue([]),
      getSelectedPortfolioSymbols: vi.fn().mockResolvedValue([]),
      getTemperatureUnit: vi.fn().mockResolvedValue('C'),
      getCommuteRoute: vi.fn().mockResolvedValue(null),
      getDigestSchedule: vi.fn().mockResolvedValue([]),
      getLanguage: vi.fn().mockResolvedValue('en'),
      getNewsCategoryPreferences: vi.fn().mockResolvedValue([]),
      getFocusAreaSelections: vi.fn().mockResolvedValue({
        selectedAreaIds: [],
        selectedSubcategoryIds: [],
      }),
      getQuoteFactPreferences: vi.fn().mockResolvedValue({
        quoteCategories: [],
        factCategories: [],
        quotesPerDay: 0,
        factsPerDay: 0,
      }),
      getSocialPulsePreferences: vi.fn().mockResolvedValue({
        twitterCount: 0,
        linkedinCount: 0,
      }),
      getWidgetLayoutPreferences: vi.fn().mockResolvedValue({}),
      setTemperatureUnit: setTemperatureUnitMock,
      setCommuteRoute: vi.fn(),
      setWeatherLocations: vi.fn(),
    }));
    vi.doMock('./integrationService', () => ({
      fetchConnectedEmails: vi.fn().mockResolvedValue([]),
      fetchUnreadMessages: vi.fn().mockResolvedValue([]),
      getIntegrationConnections: vi.fn().mockResolvedValue({
        gmail: { connected: false },
        outlook: { connected: false },
        slack: { connected: false },
        messenger: { connected: false },
      }),
    }));
    vi.doMock('./authService', () => ({
      getCurrentAuthToken: vi.fn().mockResolvedValue('token-123'),
      getCurrentUserProfile: vi.fn().mockResolvedValue(null),
      getPreferredDisplayName: vi.fn().mockReturnValue('Test'),
    }));
    vi.doMock('./weatherService', () => ({ fetchAggregatedWeather: vi.fn() }));
    vi.doMock('./digestService', () => ({ fetchDigestSignals: vi.fn().mockResolvedValue([]) }));
    vi.doMock('./taskService', () => ({ fetchUpcomingTasks: vi.fn().mockResolvedValue([]) }));
    vi.doMock('./wisdomFactService', () => ({
      fetchDailyWisdom: vi.fn().mockResolvedValue({ quote: 'Q', author: 'A', category: 'C' }),
      fetchRandomFact: vi.fn().mockResolvedValue({ title: 'F', body: 'B', icon: 'i' }),
    }));
    vi.doMock('./learningService', () => ({
      fetchFocusDrivenContent: vi.fn().mockResolvedValue({
        book: { title: 'Book', readTime: '4', image: 'img' },
        careerTip: { title: 'Career', readTime: '3', tag: 'TIP' },
      }),
    }));
    vi.doMock('./marketService', () => ({
      fetchMarketSnapshot: vi.fn().mockResolvedValue({
        total: 'Market total',
        change: '+1.0%',
        stocks: [{ name: 'S&P 500', change: '+1.0%', positive: true }],
      }),
    }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('Set temperature to fahrenheit');

    expect(reply).toBe('Done. Temperature unit is now Fahrenheit.');
    expect(setTemperatureUnitMock).toHaveBeenCalledWith('F');
  });

  it('returns allowlisted digest news directly', async () => {
    global.fetch = vi.fn() as unknown as typeof fetch;
    vi.doMock('./http', () => ({ postJson: vi.fn() }));
    vi.doMock('./authService', () => ({
      getCurrentAuthToken: vi.fn().mockResolvedValue(null),
      getCurrentUserProfile: vi.fn().mockResolvedValue(null),
      getPreferredDisplayName: vi.fn().mockReturnValue('Test'),
    }));
    vi.doMock('./preferencesService', () => ({
      getWeatherLocations: vi.fn().mockResolvedValue([]),
      getSelectedPortfolioSymbols: vi.fn().mockResolvedValue([]),
      getTemperatureUnit: vi.fn().mockResolvedValue('C'),
      getCommuteRoute: vi.fn().mockResolvedValue(null),
      getDigestSchedule: vi.fn().mockResolvedValue([]),
      getLanguage: vi.fn().mockResolvedValue('en'),
      getNewsCategoryPreferences: vi.fn().mockResolvedValue([]),
      getFocusAreaSelections: vi.fn().mockResolvedValue({
        selectedAreaIds: [],
        selectedSubcategoryIds: [],
      }),
      getQuoteFactPreferences: vi.fn().mockResolvedValue({
        quoteCategories: [],
        factCategories: [],
        quotesPerDay: 0,
        factsPerDay: 0,
      }),
      getSocialPulsePreferences: vi.fn().mockResolvedValue({
        twitterCount: 0,
        linkedinCount: 0,
      }),
      getWidgetLayoutPreferences: vi.fn().mockResolvedValue({}),
      setTemperatureUnit: vi.fn(),
      setCommuteRoute: vi.fn(),
      setWeatherLocations: vi.fn(),
    }));
    vi.doMock('./integrationService', () => ({
      fetchConnectedEmails: vi.fn().mockResolvedValue([]),
      fetchUnreadMessages: vi.fn().mockResolvedValue([]),
      getIntegrationConnections: vi.fn().mockResolvedValue({
        gmail: { connected: false },
        outlook: { connected: false },
        slack: { connected: false },
        messenger: { connected: false },
      }),
    }));
    vi.doMock('./digestService', () => ({
      fetchDigestSignals: vi.fn().mockResolvedValue([
        { id: 'n1', title: 'Headline 1', description: 'Desc 1', icon: '📰' },
      ]),
      fetchRecommendations: vi.fn().mockResolvedValue([]),
      fetchSocialPulse: vi.fn().mockResolvedValue({
        twitter: { text: 't', author: '@t', time: 'now' },
        linkedin: { text: 'l', author: '@l', time: 'now' },
      }),
    }));
    vi.doMock('./taskService', () => ({ fetchUpcomingTasks: vi.fn().mockResolvedValue([]) }));
    vi.doMock('./weatherService', () => ({ fetchAggregatedWeather: vi.fn() }));
    vi.doMock('./wisdomFactService', () => ({
      fetchDailyWisdom: vi.fn().mockResolvedValue({ quote: 'Q', author: 'A', category: 'C' }),
      fetchRandomFact: vi.fn().mockResolvedValue({ title: 'F', body: 'B', icon: 'i' }),
    }));
    vi.doMock('./learningService', () => ({
      fetchFocusDrivenContent: vi.fn().mockResolvedValue({
        book: { title: 'Book', readTime: '4', image: 'img' },
        careerTip: { title: 'Career', readTime: '3', tag: 'TIP' },
      }),
    }));
    vi.doMock('./marketService', () => ({
      fetchMarketSnapshot: vi.fn().mockResolvedValue({
        total: 'Market total',
        change: '+1.0%',
        stocks: [{ name: 'S&P 500', change: '+1.0%', positive: true }],
      }),
    }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('show news');

    expect(reply).toContain('News:');
    expect(reply).toContain('Headline 1');
  });

  it('returns allowlisted random fact directly', async () => {
    global.fetch = vi.fn() as unknown as typeof fetch;
    vi.doMock('./http', () => ({ postJson: vi.fn() }));
    vi.doMock('./authService', () => ({
      getCurrentAuthToken: vi.fn().mockResolvedValue(null),
      getCurrentUserProfile: vi.fn().mockResolvedValue(null),
      getPreferredDisplayName: vi.fn().mockReturnValue('Test'),
    }));
    vi.doMock('./preferencesService', () => ({
      getWeatherLocations: vi.fn().mockResolvedValue([]),
      getSelectedPortfolioSymbols: vi.fn().mockResolvedValue([]),
      getTemperatureUnit: vi.fn().mockResolvedValue('C'),
      getCommuteRoute: vi.fn().mockResolvedValue(null),
      getDigestSchedule: vi.fn().mockResolvedValue([]),
      getLanguage: vi.fn().mockResolvedValue('en'),
      getNewsCategoryPreferences: vi.fn().mockResolvedValue([]),
      getFocusAreaSelections: vi.fn().mockResolvedValue({
        selectedAreaIds: [],
        selectedSubcategoryIds: [],
      }),
      getQuoteFactPreferences: vi.fn().mockResolvedValue({
        quoteCategories: [],
        factCategories: [],
        quotesPerDay: 0,
        factsPerDay: 0,
      }),
      getSocialPulsePreferences: vi.fn().mockResolvedValue({
        twitterCount: 0,
        linkedinCount: 0,
      }),
      getWidgetLayoutPreferences: vi.fn().mockResolvedValue({}),
      setTemperatureUnit: vi.fn(),
      setCommuteRoute: vi.fn(),
      setWeatherLocations: vi.fn(),
    }));
    vi.doMock('./integrationService', () => ({
      fetchConnectedEmails: vi.fn().mockResolvedValue([]),
      fetchUnreadMessages: vi.fn().mockResolvedValue([]),
      getIntegrationConnections: vi.fn().mockResolvedValue({
        gmail: { connected: false },
        outlook: { connected: false },
        slack: { connected: false },
        messenger: { connected: false },
      }),
    }));
    vi.doMock('./digestService', () => ({
      fetchDigestSignals: vi.fn().mockResolvedValue([]),
      fetchRecommendations: vi.fn().mockResolvedValue([]),
      fetchSocialPulse: vi.fn().mockResolvedValue({
        twitter: { text: 't', author: '@t', time: 'now' },
        linkedin: { text: 'l', author: '@l', time: 'now' },
      }),
    }));
    vi.doMock('./wisdomFactService', () => ({
      fetchDailyWisdom: vi.fn().mockResolvedValue({ quote: 'Q', author: 'A', category: 'C' }),
      fetchRandomFact: vi.fn().mockResolvedValue({ title: 'Cosmic', body: 'Stardust', icon: 'i' }),
    }));
    vi.doMock('./taskService', () => ({ fetchUpcomingTasks: vi.fn().mockResolvedValue([]) }));
    vi.doMock('./weatherService', () => ({ fetchAggregatedWeather: vi.fn() }));
    vi.doMock('./learningService', () => ({
      fetchFocusDrivenContent: vi.fn().mockResolvedValue({
        book: { title: 'Book', readTime: '4', image: 'img' },
        careerTip: { title: 'Career', readTime: '3', tag: 'TIP' },
      }),
    }));
    vi.doMock('./marketService', () => ({
      fetchMarketSnapshot: vi.fn().mockResolvedValue({
        total: 'Market total',
        change: '+1.0%',
        stocks: [{ name: 'S&P 500', change: '+1.0%', positive: true }],
      }),
    }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('show facts');

    expect(reply).toContain('Cosmic');
    expect(reply).toContain('Stardust');
  });

  it('returns deterministic local fallback when model and backend fail', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.example.com';

    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    global.fetch = fetchMock as unknown as typeof fetch;

    const postJsonMock = vi.fn().mockRejectedValue(new Error('backend down'));
    vi.doMock('./http', () => ({ postJson: postJsonMock }));
    mockContextDependencies();
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('Test');

    expect(reply).toBe(
      'I can help with coding, writing, planning, learning, and daily decisions. Ask me anything.'
    );
  });

  it('answers Croatian access questions from in-app context before calling the model', async () => {
    global.fetch = vi.fn() as unknown as typeof fetch;
    const postJsonMock = vi.fn();
    vi.doMock('./http', () => ({ postJson: postJsonMock }));
    vi.doMock('./authService', () => ({
      getCurrentAuthToken: vi.fn().mockResolvedValue('token-123'),
      getCurrentUserProfile: vi.fn().mockResolvedValue({
        id: 'u1',
        email: 'user@test.com',
        fullName: 'Filip Ozbolt',
      }),
      getPreferredDisplayName: vi.fn().mockReturnValue('Filip'),
    }));
    vi.doMock('./preferencesService', () => ({
      getWeatherLocations: vi.fn().mockResolvedValue(['Zagreb']),
      getSelectedPortfolioSymbols: vi.fn().mockResolvedValue(['NVDA']),
      getTemperatureUnit: vi.fn().mockResolvedValue('C'),
      getCommuteRoute: vi.fn().mockResolvedValue(null),
      getDigestSchedule: vi.fn().mockResolvedValue([]),
      getLanguage: vi.fn().mockResolvedValue('hr'),
      getNewsCategoryPreferences: vi.fn().mockResolvedValue([
        { id: 'geopolitics', name: 'Geopolitika', quantity: 3, description: '', image: '', icon: '', sourceSubreddits: [] },
      ]),
      getFocusAreaSelections: vi.fn().mockResolvedValue({
        selectedAreaIds: ['Stoicizam'],
        selectedSubcategoryIds: ['Marcus Aurelius'],
      }),
      getQuoteFactPreferences: vi.fn().mockResolvedValue({
        quoteCategories: ['Stoicizam'],
        factCategories: ['Znanost'],
        quotesPerDay: 2,
        factsPerDay: 1,
      }),
      getSocialPulsePreferences: vi.fn().mockResolvedValue({
        twitterCount: 2,
        linkedinCount: 1,
      }),
      getWidgetLayoutPreferences: vi.fn().mockResolvedValue({
        weather: true,
        socialPulse: true,
      }),
      setTemperatureUnit: vi.fn(),
      setCommuteRoute: vi.fn(),
      setWeatherLocations: vi.fn(),
    }));
    vi.doMock('./integrationService', () => ({
      fetchConnectedEmails: vi.fn().mockResolvedValue([]),
      fetchUnreadMessages: vi.fn().mockResolvedValue([]),
      getIntegrationConnections: vi.fn().mockResolvedValue({
        gmail: { connected: true },
        outlook: { connected: false },
        slack: { connected: false },
        messenger: { connected: false },
      }),
    }));
    vi.doMock('./weatherService', () => ({
      fetchAggregatedWeather: vi.fn().mockResolvedValue({
        location: 'Zagreb',
        condition: 'Clear',
        temp: 12,
        unit: 'C',
      }),
    }));
    vi.doMock('./digestService', () => ({
      fetchDigestSignals: vi.fn().mockResolvedValue([{ id: 'n1', title: 'Naslov', description: 'Opis', icon: '📰' }]),
      fetchRecommendations: vi.fn().mockResolvedValue([{ id: 'r1', title: 'Preporuka', summary: 'Sažetak', icon: '✨' }]),
      fetchSocialPulse: vi.fn().mockResolvedValue({
        twitter: { text: 'Objava', author: '@x', time: 'sad' },
        linkedin: { text: 'Objava 2', author: '@li', time: 'sad' },
        twitterItems: [{ id: 't1', text: 'Objava', author: '@x', time: 'sad' }],
        linkedinItems: [{ id: 'l1', text: 'Objava 2', author: '@li', time: 'sad' }],
      }),
    }));
    vi.doMock('./taskService', () => ({
      fetchUpcomingTasks: vi.fn().mockResolvedValue([]),
    }));
    vi.doMock('./wisdomFactService', () => ({
      fetchDailyWisdom: vi.fn().mockResolvedValue({ quote: 'Q', author: 'A', category: 'Stoicizam' }),
      fetchRandomFact: vi.fn().mockResolvedValue({ title: 'Fact', body: 'Body', icon: 'i' }),
    }));
    vi.doMock('./learningService', () => ({
      fetchFocusDrivenContent: vi.fn().mockResolvedValue({
        book: { title: 'Book', readTime: '4', image: 'img' },
        careerTip: { title: 'Career', readTime: '3', tag: 'TIP' },
      }),
    }));
    vi.doMock('./marketService', () => ({
      fetchMarketSnapshot: vi.fn().mockResolvedValue({
        total: 'Your assets averaged +1.0% today',
        change: '+1.0%',
        stocks: [{ name: 'NVDA', change: '+1.0%', positive: true }],
      }),
    }));

    const { sendBriMessage } = await import('./chatService');
    const reply = await sendBriMessage('Ček zar nemaš pristup mojima odabranim stvarima?');

    expect(reply).toContain('Da. Imam pristup sigurnom, neosjetljivom kontekstu');
    expect(reply).toContain('Aktivne kategorije vijesti');
    expect(reply).toContain('Praćena imovina: NVDA');
    expect(postJsonMock).not.toHaveBeenCalled();
  });

  it('returns guidance for an empty message', async () => {
    global.fetch = vi.fn() as unknown as typeof fetch;
    vi.doMock('./http', () => ({ postJson: vi.fn() }));
    mockContextDependencies();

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
    mockContextDependencies();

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
    mockContextDependencies();

    const { aggregateWeatherWithBri } = await import('./chatService');
    const result = await aggregateWeatherWithBri('London', [
      { source: 'open-meteo', tempC: 12, condition: 'Cloudy' },
    ]);

    expect(result).toBeNull();
  });
});
