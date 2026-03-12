import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { HomeTopBar, GreetingSection, DigestTabBar } from '../../components/home';
import {
  DailyPulseWidget,
  MorningBriefingWidget,
  UpcomingTasksWidget,
  EmailSummariesWidget,
  UnreadMessagesWidget,
  ThreeThingsWidget,
  FinanceWidget,
  KnowledgeLearningWidget,
  CareerProductivityWidget,
  SocialPulseWidget,
  RecommendationsWidget,
  PersonalizedNewsSectionsWidget,
  DailyWisdomWidget,
  RandomFactWidget,
} from '../../components/widgets';
import { fetchMarketSnapshot } from '../../services/marketService';
import {
  fetchDigestSignals,
  fetchRecommendations,
  fetchSocialPulse,
} from '../../services/digestService';
import { fetchAggregatedWeather } from '../../services/weatherService';
import { getCurrentUserProfile, getPreferredDisplayName } from '../../services/authService';
import { fetchConnectedEmails, fetchUnreadMessages } from '../../services/integrationService';
import {
  buildDigestScheduleSummary,
  getDigestSchedule,
  getFocusAreaSelections,
  getQuoteFactPreferences,
  getNewsCategoryPreferences,
  getSelectedPortfolioSymbols,
  getTemperatureUnit,
  getWeatherLocations,
  getWidgetLayoutPreferences,
  getWidgetOrderPreferences,
  setWeatherLocations,
  type FocusAreaSelections,
  type NewsCategoryPreference,
  type QuoteFactPreferences,
  type WidgetPreferenceKey,
  type WidgetLayoutPreferences,
  type TemperatureUnit,
} from '../../services/preferencesService';
import {
  buildAvailableLocationOptions,
  canAddLocation,
  isLocationSelected,
  sanitizeLocationInput,
} from '../../services/weatherLocationPickerService';
import { fetchUpcomingTasks } from '../../services/taskService';
import {
  fetchMorningBriefingData,
  type MorningBriefingData,
} from '../../services/morningBriefingService';
import {
  fetchPersonalizedNewsSections,
  type PersonalizedNewsSection,
} from '../../services/personalizedNewsService';
import {
  fetchDailyWisdomList,
  fetchRandomFactList,
  type RandomFactItem,
  type WisdomQuote,
} from '../../services/wisdomFactService';
import { fetchFocusDrivenContent } from '../../services/learningService';
import {
  getSavedItems,
  toggleSavedItem,
  type SavedDigestItem,
} from '../../services/savedItemsService';
import {
  generateRecommendedForUserByCategory,
  recordDigestSnapshot,
  trackDigestEvent,
} from '../../services/digestHistoryService';
import { useAppPalette } from '../../theme/useAppPalette';
import type {
  Book,
  CareerTip,
  Email,
  Portfolio,
  Recommendation,
  Signal,
  SocialPulse,
  Task,
  UnreadMessage,
  Weather,
} from '../../types';

interface HomeScreenProps {
  navigation: any;
}

const LOCATION_POOL = [
  'Ljubljana',
  'London',
  'New York',
  'Tokyo',
  'Singapore',
  'Berlin',
  'Sydney',
  'Paris',
  'Toronto',
  'Dubai',
  'San Francisco',
  'Madrid',
];
const MAX_WEATHER_LOCATIONS = 5;
const DIGEST_TABS = ['Digest', 'News', 'Finance', 'Social apps'] as const;
type DigestTab = (typeof DIGEST_TABS)[number];

const FALLBACK_WEATHER: Weather[] = [];

const FALLBACK_PORTFOLIO: Portfolio = {
  total: '$42,850.40',
  change: '+0.00%',
  stocks: [
    { name: 'S&P 500', change: '+0.00%', positive: true },
    { name: 'NASDAQ', change: '+0.00%', positive: true },
  ],
};

const FALLBACK_SOCIAL: SocialPulse = {
  twitter: {
    text: '"Social feeds are syncing. Pull refresh to update."',
    author: '@briefly',
    time: 'now',
  },
  linkedin: {
    text: '"Business feeds are syncing. Pull refresh to update."',
    author: 'Briefly Team',
    time: 'now',
  },
};

const FALLBACK_TASKS: Task[] = [
  {
    id: 'fallback-task-1',
    title: 'Daily review',
    subtitle: 'Open your top updates and priorities',
    time: '9:00 AM',
    done: false,
  },
];

const FALLBACK_MORNING_BRIEFING: MorningBriefingData = {
  heading: 'Ready for your day?',
  body: 'No upcoming calendar events found. Add your commute route in Settings to get live traffic checks.',
  primaryChipLabel: 'No events',
  secondaryChipLabel: 'Add route',
  secondaryChipAction: 'configure-route',
};

const FALLBACK_WISDOM: WisdomQuote = {
  quote:
    'Very little is needed to make a happy life; it is all within yourself, in your way of thinking.',
  author: 'Marcus Aurelius',
  category: 'Stoicism',
};

const FALLBACK_FACT: RandomFactItem = {
  title: 'Cosmic Recyclers',
  body: 'Every atom in your body was once inside a star that exploded. We are literally made of stardust.',
  icon: 'bulb-outline',
};

const FALLBACK_BOOK: Book = {
  title: 'Atomic Habits',
  readTime: '12 min read summary',
  image:
    'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=200&h=280&fit=crop',
};

const FALLBACK_CAREER_TIP: CareerTip = {
  title: 'Design your day around one high-value task',
  readTime: '3 min read',
  tag: 'PRO TIP',
};

const DEFAULT_WIDGET_LAYOUT: WidgetLayoutPreferences = {
  morningBriefing: true,
  dailyPulse: true,
  threeThings: true,
  personalizedNews: true,
  emailDigest: true,
  upcomingTasks: true,
  unreadMessages: true,
  socialPulse: true,
  financeOverview: true,
  knowledgeLearning: true,
  careerProductivity: true,
  recommendations: true,
  quoteOfDay: true,
  dailyFact: true,
};
const DEFAULT_WIDGET_ORDER: WidgetPreferenceKey[] = [
  'dailyPulse',
  'morningBriefing',
  'threeThings',
  'personalizedNews',
  'quoteOfDay',
  'dailyFact',
  'upcomingTasks',
  'emailDigest',
  'unreadMessages',
  'socialPulse',
  'financeOverview',
  'knowledgeLearning',
  'careerProductivity',
  'recommendations',
];

function estimateWordMinutes(value: string, wordsPerMinute = 180): number {
  const wordCount = value.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount === 0) {
    return 0;
  }
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
}

function estimateDigestReadTime(input: {
  showNews: boolean;
  showSocial: boolean;
  showFinance: boolean;
  widgetLayout: WidgetLayoutPreferences;
  weatherCards: Weather[];
  morningBriefing: MorningBriefingData;
  signals: Signal[];
  personalizedNewsSections: PersonalizedNewsSection[];
  wisdomItems: WisdomQuote[];
  randomFacts: RandomFactItem[];
  showWisdomWidget: boolean;
  showFactWidget: boolean;
  tasks: Task[];
  emails: Email[];
  unreadMessages: UnreadMessage[];
  socialPulse: SocialPulse;
  recommendations: Recommendation[];
  learningBook: Book;
  careerTip: CareerTip;
}): number {
  let total = 0;

  if (input.showNews) {
    if (input.widgetLayout.dailyPulse && input.weatherCards.length > 0) {
      total += Math.max(
        1,
        estimateWordMinutes(
          input.weatherCards
            .map(
              (weather) =>
                `${weather.location ?? ''} ${weather.condition} ${weather.description}`
            )
            .join(' '),
          220
        )
      );
    }
    if (input.widgetLayout.morningBriefing) {
      total += Math.max(
        1,
        estimateWordMinutes(
          `${input.morningBriefing.heading} ${input.morningBriefing.body} ${input.morningBriefing.primaryChipLabel} ${input.morningBriefing.secondaryChipLabel}`,
          220
        )
      );
    }
    if (input.widgetLayout.threeThings) {
      total += Math.max(
        1,
        estimateWordMinutes(
          input.signals.map((item) => `${item.title} ${item.description}`).join(' '),
          180
        )
      );
    }
    if (input.widgetLayout.personalizedNews) {
      total += Math.max(
        1,
        estimateWordMinutes(
          input.personalizedNewsSections
            .map((section) =>
              section.items.map((item) => `${section.title} ${item.title} ${item.summary}`).join(' ')
            )
            .join(' '),
          190
        )
      );
    }
    if (input.widgetLayout.quoteOfDay && input.showWisdomWidget) {
      total += Math.max(
        1,
        estimateWordMinutes(
          input.wisdomItems.map((item) => `${item.quote} ${item.author} ${item.category}`).join(' '),
          170
        )
      );
    }
    if (input.widgetLayout.dailyFact && input.showFactWidget) {
      total += Math.max(
        1,
        estimateWordMinutes(
          input.randomFacts.map((item) => `${item.title} ${item.body}`).join(' '),
          180
        )
      );
    }
    if (input.widgetLayout.recommendations) {
      total += Math.max(
        1,
        estimateWordMinutes(
          input.recommendations.map((item) => `${item.title} ${item.subtitle}`).join(' '),
          190
        )
      );
    }
  }

  if (input.showSocial) {
    if (input.widgetLayout.upcomingTasks) {
      total += Math.max(
        1,
        estimateWordMinutes(
          input.tasks.map((item) => `${item.title} ${item.subtitle} ${item.time}`).join(' '),
          220
        )
      );
    }
    if (input.widgetLayout.emailDigest) {
      total += Math.max(
        1,
        estimateWordMinutes(
          input.emails.map((item) => `${item.title} ${item.sender} ${item.preview}`).join(' '),
          220
        )
      );
    }
    if (input.widgetLayout.unreadMessages) {
      total += Math.max(
        1,
        estimateWordMinutes(
          input.unreadMessages
            .map((item) => `${item.platform} ${item.sender} ${item.preview}`)
            .join(' '),
          220
        )
      );
    }
    if (input.widgetLayout.socialPulse) {
      total += Math.max(
        1,
        estimateWordMinutes(
          `${input.socialPulse.twitter.text} ${input.socialPulse.linkedin.text}`,
          220
        )
      );
    }
  }

  if (input.showFinance) {
    if (input.widgetLayout.financeOverview) {
      total += 1;
    }
    if (input.widgetLayout.knowledgeLearning) {
      total += Math.max(
        1,
        estimateWordMinutes(`${input.learningBook.title} ${input.learningBook.readTime}`, 220)
      );
    }
    if (input.widgetLayout.careerProductivity) {
      total += Math.max(
        1,
        estimateWordMinutes(`${input.careerTip.title} ${input.careerTip.readTime}`, 220)
      );
    }
  }

  return Math.max(1, total);
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const [displayName, setDisplayName] = useState('there');
  const [historyUserKey, setHistoryUserKey] = useState('guest');
  const [selectedTab, setSelectedTab] = useState<DigestTab>('Digest');
  const [portfolio, setPortfolio] = useState<Portfolio>(FALLBACK_PORTFOLIO);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [socialPulse, setSocialPulse] = useState<SocialPulse>(FALLBACK_SOCIAL);
  const [emails, setEmails] = useState<Email[]>([]);
  const [unreadMessages, setUnreadMessages] = useState<UnreadMessage[]>([]);
  const [tasks, setTasks] = useState<Task[]>(FALLBACK_TASKS);
  const [weatherLocations, setWeatherLocationsState] = useState<string[]>([]);
  const [temperatureUnit, setTemperatureUnitState] = useState<TemperatureUnit>('C');
  const [selectedPortfolioSymbols, setSelectedPortfolioSymbols] = useState<string[]>([]);
  const [newsCategoryPreferences, setNewsCategoryPreferencesState] = useState<NewsCategoryPreference[]>([]);
  const [focusAreaSelections, setFocusAreaSelectionsState] = useState<FocusAreaSelections>({
    selectedAreaIds: [],
    selectedSubcategoryIds: [],
  });
  const [quoteFactPreferences, setQuoteFactPreferencesState] = useState<QuoteFactPreferences>({
    quoteCategories: [],
    factCategories: [],
    quotesPerDay: 1,
    factsPerDay: 1,
  });
  const [scheduleSummary, setScheduleSummary] = useState('Updates daily at 08:30 AM');
  const [weatherCards, setWeatherCards] = useState<Weather[]>(FALLBACK_WEATHER);
  const [morningBriefing, setMorningBriefing] =
    useState<MorningBriefingData>(FALLBACK_MORNING_BRIEFING);
  const [personalizedNewsSections, setPersonalizedNewsSections] =
    useState<PersonalizedNewsSection[]>([]);
  const [wisdomItems, setWisdomItems] = useState<WisdomQuote[]>([FALLBACK_WISDOM]);
  const [randomFacts, setRandomFacts] = useState<RandomFactItem[]>([FALLBACK_FACT]);
  const [showWisdomWidget, setShowWisdomWidget] = useState(true);
  const [showFactWidget, setShowFactWidget] = useState(true);
  const [widgetLayout, setWidgetLayout] =
    useState<WidgetLayoutPreferences>(DEFAULT_WIDGET_LAYOUT);
  const [widgetOrder, setWidgetOrder] =
    useState<WidgetPreferenceKey[]>(DEFAULT_WIDGET_ORDER);
  const [learningBook, setLearningBook] = useState<Book>(FALLBACK_BOOK);
  const [careerTip, setCareerTip] = useState<CareerTip>(FALLBACK_CAREER_TIP);
  const [savedItemIds, setSavedItemIds] = useState<string[]>([]);
  const [locationPickerVisible, setLocationPickerVisible] = useState(false);
  const [locationQuery, setLocationQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bootstrapReady, setBootstrapReady] = useState(false);
  const refreshRequestId = useRef(0);

  const availableLocations = useMemo(() => {
    return buildAvailableLocationOptions(LOCATION_POOL, weatherLocations, locationQuery);
  }, [locationQuery, weatherLocations]);

  const normalizedLocationQuery = useMemo(
    () => sanitizeLocationInput(locationQuery),
    [locationQuery]
  );
  const queryAlreadySelected = useMemo(
    () => isLocationSelected(weatherLocations, normalizedLocationQuery),
    [weatherLocations, normalizedLocationQuery]
  );
  const canAddTypedLocation = useMemo(
    () => canAddLocation(weatherLocations, normalizedLocationQuery, MAX_WEATHER_LOCATIONS),
    [weatherLocations, normalizedLocationQuery]
  );

  const newsPreferencesKey = useMemo(
    () =>
      JSON.stringify(
        newsCategoryPreferences.map((item) => ({
          id: item.id,
          quantity: item.quantity,
        }))
      ),
    [newsCategoryPreferences]
  );

  const quoteFactPreferencesKey = useMemo(
    () =>
      JSON.stringify({
        quoteCategories: quoteFactPreferences.quoteCategories,
        factCategories: quoteFactPreferences.factCategories,
        quotesPerDay: quoteFactPreferences.quotesPerDay,
        factsPerDay: quoteFactPreferences.factsPerDay,
      }),
    [quoteFactPreferences]
  );

  const focusAreaSelectionsKey = useMemo(
    () => JSON.stringify(focusAreaSelections),
    [focusAreaSelections]
  );

  const reloadSavedIds = async () => {
    const saved = await getSavedItems();
    setSavedItemIds(saved.map((item) => item.id));
  };

  const loadPreferences = async () => {
    const [unit, locations, symbols, schedule, focusAreas, quoteFact, savedWidgetLayout, savedWidgetOrder, newsPreferences] = await Promise.all([
      getTemperatureUnit(),
      getWeatherLocations(),
      getSelectedPortfolioSymbols(),
      getDigestSchedule(),
      getFocusAreaSelections(),
      getQuoteFactPreferences(),
      getWidgetLayoutPreferences(),
      getWidgetOrderPreferences(),
      getNewsCategoryPreferences(),
    ]);
    setTemperatureUnitState(unit);
    setWeatherLocationsState(locations);
    setSelectedPortfolioSymbols(symbols);
    setScheduleSummary(buildDigestScheduleSummary(schedule));
    setFocusAreaSelectionsState(focusAreas);
    setQuoteFactPreferencesState(quoteFact);
    setNewsCategoryPreferencesState(newsPreferences);
    setShowWisdomWidget(quoteFact.quoteCategories.length > 0 && quoteFact.quotesPerDay > 0);
    setShowFactWidget(quoteFact.factCategories.length > 0 && quoteFact.factsPerDay > 0);
    setWidgetLayout(savedWidgetLayout);
    setWidgetOrder(savedWidgetOrder);
  };

  const loadDigestData = async (tab: DigestTab, forceRefresh = false) => {
    const requestId = refreshRequestId.current + 1;
    refreshRequestId.current = requestId;
    setIsRefreshing(true);
    setLoadError(null);
    try {
      const shouldLoadNews = tab === 'Digest' || tab === 'News';
      const shouldLoadSocial = tab === 'Digest' || tab === 'Social apps';
      const shouldLoadFinance =
        (tab === 'Digest' || tab === 'Finance') && selectedPortfolioSymbols.length > 0;

      const [
        marketData,
        signalData,
        socialData,
        recommendationData,
        weatherData,
        emailData,
        unreadData,
        taskData,
        briefingData,
        personalizedSectionsData,
        wisdomData,
        factData,
        focusDrivenContent,
      ] =
        await Promise.all([
          shouldLoadFinance
            ? fetchMarketSnapshot(selectedPortfolioSymbols, forceRefresh)
            : Promise.resolve(null),
          shouldLoadNews ? fetchDigestSignals(tab) : Promise.resolve([]),
          shouldLoadSocial ? fetchSocialPulse() : Promise.resolve(null),
          shouldLoadNews ? fetchRecommendations() : Promise.resolve([]),
          shouldLoadNews
            ? Promise.all(
                weatherLocations.map((location) =>
                  fetchAggregatedWeather(location, temperatureUnit, forceRefresh)
                )
              )
            : Promise.resolve([]),
          shouldLoadSocial ? fetchConnectedEmails(10) : Promise.resolve([]),
          shouldLoadSocial ? fetchUnreadMessages(10) : Promise.resolve([]),
          shouldLoadSocial ? fetchUpcomingTasks(10) : Promise.resolve([]),
          shouldLoadNews ? fetchMorningBriefingData() : Promise.resolve(null),
          shouldLoadNews
            ? fetchPersonalizedNewsSections(newsCategoryPreferences)
            : Promise.resolve([]),
          shouldLoadNews
            ? fetchDailyWisdomList(
                quoteFactPreferences.quotesPerDay,
                quoteFactPreferences.quoteCategories
              )
            : Promise.resolve([]),
          shouldLoadNews
            ? fetchRandomFactList(
                quoteFactPreferences.factsPerDay,
                quoteFactPreferences.factCategories
              )
            : Promise.resolve([]),
          shouldLoadFinance ? fetchFocusDrivenContent() : Promise.resolve(null),
        ]);

      if (marketData) {
        setPortfolio(marketData);
      }

      if (shouldLoadNews) {
        const normalizedSignals = signalData.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          icon: item.icon,
          url: item.url,
        }));

        setSignals(normalizedSignals);
        setRecommendations(recommendationData);
        setWeatherCards(weatherData);
        setMorningBriefing(briefingData ?? FALLBACK_MORNING_BRIEFING);
        setPersonalizedNewsSections(personalizedSectionsData);
        setWisdomItems(wisdomData.length > 0 ? wisdomData : [FALLBACK_WISDOM]);
        setRandomFacts(factData.length > 0 ? factData : [FALLBACK_FACT]);

        await recordDigestSnapshot(historyUserKey, {
          tab,
          signals: normalizedSignals,
          personalizedSections: personalizedSectionsData,
          recommendations: recommendationData,
        });

        void (async () => {
          try {
            const smartRecommendations = await generateRecommendedForUserByCategory(
              historyUserKey,
              newsCategoryPreferences,
              recommendationData
            );
            if (refreshRequestId.current !== requestId) {
              return;
            }
            setRecommendations(smartRecommendations);
          } catch {
            // recommendation refinement should not block primary feed rendering
          }
        })();
      }

      if (shouldLoadNews && weatherLocations.length === 0) {
        setWeatherCards([]);
      }

      if (shouldLoadSocial) {
        if (socialData) {
          setSocialPulse({
            twitter: socialData.twitter,
            linkedin: socialData.linkedin,
          });
        }
        setEmails(emailData);
        setUnreadMessages(unreadData);
        setTasks(taskData.length > 0 ? taskData : FALLBACK_TASKS);
      }

      if (shouldLoadFinance && focusDrivenContent) {
        setLearningBook(focusDrivenContent.book);
        setCareerTip(focusDrivenContent.careerTip);
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to load digest data. Tap to retry.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleToggleSaved = async (item: SavedDigestItem) => {
    await toggleSavedItem(item);
    await reloadSavedIds();
    await trackDigestEvent(historyUserKey, {
      type: 'save',
      section: item.type.toLowerCase(),
      itemId: item.id,
      title: item.title,
      topic: item.type.toLowerCase(),
      url: item.link,
    });
  };

  const isSaved = (id: string): boolean => savedItemIds.includes(id);

  const handleAddLocation = () => {
    if (weatherLocations.length >= MAX_WEATHER_LOCATIONS) {
      return;
    }
    setLocationPickerVisible(true);
  };

  const addWeatherLocation = async (location: string) => {
    const sanitized = sanitizeLocationInput(location);
    if (!canAddLocation(weatherLocations, sanitized, MAX_WEATHER_LOCATIONS)) {
      return;
    }
    const next = [...weatherLocations, sanitized];
    setWeatherLocationsState(next);
    await setWeatherLocations(next);
    setLocationQuery('');
    setLocationPickerVisible(false);
  };

  const handleSelectLocation = async (location: string) => {
    await addWeatherLocation(location);
  };

  const handleConfirmTypedLocation = async () => {
    await addWeatherLocation(normalizedLocationQuery);
  };

  const handleRemoveLocation = async (location: string) => {
    const next = weatherLocations.filter((item) => item !== location);
    setWeatherLocationsState(next);
    await setWeatherLocations(next);
  };

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      const [, , user] = await Promise.all([
        loadPreferences(),
        reloadSavedIds(),
        getCurrentUserProfile(),
      ]);
      if (mounted) {
        setDisplayName(getPreferredDisplayName(user));
        setHistoryUserKey(user?.id ?? 'guest');
        setBootstrapReady(true);
      }
    };
    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.('focus', () => {
      void (async () => {
        const [, , user] = await Promise.all([
          loadPreferences(),
          reloadSavedIds(),
          getCurrentUserProfile(),
        ]);
        setDisplayName(getPreferredDisplayName(user));
        setHistoryUserKey(user?.id ?? 'guest');
      })();
    });
    return unsubscribe;
    // navigation listener intentionally set once for focus refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation]);

  useEffect(() => {
    if (!bootstrapReady) {
      return;
    }
    loadDigestData(selectedTab);
    // selectedTab, weather prefs and selected symbols intentionally drive refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    bootstrapReady,
    historyUserKey,
    selectedTab,
    weatherLocations,
    temperatureUnit,
    selectedPortfolioSymbols,
    newsPreferencesKey,
    quoteFactPreferencesKey,
    focusAreaSelectionsKey,
  ]);

  const hasFinanceInterest = selectedPortfolioSymbols.length > 0;

  const showNews = selectedTab === 'Digest' || selectedTab === 'News';
  const showFinance = (selectedTab === 'Digest' || selectedTab === 'Finance') && hasFinanceInterest;
  const showFinanceEmpty = (selectedTab === 'Digest' || selectedTab === 'Finance') && !hasFinanceInterest;
  const showSocial = selectedTab === 'Digest' || selectedTab === 'Social apps';
  const digestTabs = useMemo(
    () => [
      { value: 'Digest' as DigestTab, label: t('home.tabDigest') },
      { value: 'News' as DigestTab, label: t('home.tabNews') },
      { value: 'Finance' as DigestTab, label: t('home.tabFinance') },
      { value: 'Social apps' as DigestTab, label: t('home.tabSocial') },
    ],
    [t]
  );
  const readingTimeMinutes = useMemo(
    () =>
      estimateDigestReadTime({
        showNews,
        showSocial,
        showFinance,
        widgetLayout,
        weatherCards,
        morningBriefing,
        signals,
        personalizedNewsSections,
        wisdomItems,
        randomFacts,
        showWisdomWidget,
        showFactWidget,
        tasks,
        emails,
        unreadMessages,
        socialPulse,
        recommendations,
        learningBook,
        careerTip,
      }),
    [
      careerTip,
      emails,
      learningBook,
      morningBriefing,
      personalizedNewsSections,
      randomFacts,
      recommendations,
      showFactWidget,
      showFinance,
      showNews,
      showSocial,
      showWisdomWidget,
      signals,
      socialPulse,
      tasks,
      unreadMessages,
      weatherCards,
      widgetLayout,
      wisdomItems,
    ]
  );

  const renderWidget = (widgetKey: WidgetPreferenceKey): React.ReactNode => {
    if (!widgetLayout[widgetKey]) {
      return null;
    }

    switch (widgetKey) {
      case 'dailyPulse':
        return showNews ? (
          <DailyPulseWidget
            weatherCards={weatherCards}
            canAddLocation={weatherLocations.length < MAX_WEATHER_LOCATIONS}
            onAddLocation={handleAddLocation}
            onRefresh={() => loadDigestData(selectedTab, true)}
            refreshing={isRefreshing}
          />
        ) : null;
      case 'morningBriefing':
        return showNews ? (
          <MorningBriefingWidget
            heading={morningBriefing.heading}
            body={morningBriefing.body}
            primaryChipLabel={morningBriefing.primaryChipLabel}
            secondaryChipLabel={morningBriefing.secondaryChipLabel}
            onSecondaryChipPress={
              morningBriefing.secondaryChipAction === 'configure-route'
                ? () => navigation?.navigate?.('Settings', { openCommuteRoute: true })
                : undefined
            }
          />
        ) : null;
      case 'threeThings':
        return showNews ? (
          <ThreeThingsWidget
            items={signals}
            onOpenItem={(item) => {
              void trackDigestEvent(historyUserKey, {
                type: 'open',
                section: 'three-things',
                itemId: `signal:${item.id}`,
                title: item.title,
                topic: selectedTab.toLowerCase(),
                url: item.url,
              });
            }}
            onToggleSaveItem={(item) =>
              handleToggleSaved({
                id: `signal:${item.id}`,
                type: 'NEWS',
                title: item.title,
                subtitle: item.description,
                color: '#2563EB',
                link: item.url,
              })
            }
            isItemSaved={(item) => isSaved(`signal:${item.id}`)}
          />
        ) : null;
      case 'personalizedNews':
        return showNews ? (
          <PersonalizedNewsSectionsWidget
            sections={personalizedNewsSections}
            onOpenItem={(sectionId, item) => {
              void trackDigestEvent(historyUserKey, {
                type: 'open',
                section: `news-section:${sectionId}`,
                itemId: `section:${sectionId}:${item.id}`,
                title: item.title,
                topic: sectionId,
                url: item.url,
              });
            }}
          />
        ) : null;
      case 'quoteOfDay':
        return showNews && showWisdomWidget ? (
          <DailyWisdomWidget
            wisdomItems={wisdomItems}
            onToggleSaveItem={(wisdom, index) =>
              handleToggleSaved({
                id: `wisdom:${wisdom.author}:${index}`,
                type: 'QUOTE',
                title: wisdom.quote,
                subtitle: wisdom.category,
                author: wisdom.author,
                color: '#2563EB',
              })
            }
            isItemSaved={(wisdom, index) => isSaved(`wisdom:${wisdom.author}:${index}`)}
          />
        ) : null;
      case 'dailyFact':
        return showNews && showFactWidget ? (
          <RandomFactWidget
            facts={randomFacts}
            onToggleSaveItem={(fact, index) =>
              handleToggleSaved({
                id: `fact:${fact.title}:${index}`,
                type: 'FACT',
                title: fact.title,
                subtitle: fact.body,
                color: '#0EA5E9',
              })
            }
            isItemSaved={(fact, index) => isSaved(`fact:${fact.title}:${index}`)}
          />
        ) : null;
      case 'upcomingTasks':
        return showSocial ? <UpcomingTasksWidget tasks={tasks} /> : null;
      case 'emailDigest':
        return showSocial ? <EmailSummariesWidget emails={emails} /> : null;
      case 'unreadMessages':
        return showSocial ? <UnreadMessagesWidget messages={unreadMessages} /> : null;
      case 'socialPulse':
        return showSocial ? (
          <SocialPulseWidget
            socialPulse={socialPulse}
            onToggleSave={() =>
              handleToggleSaved({
                id: 'widget:social-pulse',
                type: 'SOCIAL',
                title: 'Social Pulse',
                subtitle: socialPulse.twitter.text,
                color: '#06B6D4',
              })
            }
            saved={isSaved('widget:social-pulse')}
          />
        ) : null;
      case 'financeOverview':
        return showFinance ? (
          <FinanceWidget
            portfolio={portfolio}
            onToggleSave={() =>
              handleToggleSaved({
                id: 'finance:portfolio',
                type: 'FINANCE',
                title: portfolio.total,
                subtitle: portfolio.stocks.map((stock) => `${stock.name} ${stock.change}`).join(' • '),
                color: '#0EA5E9',
              })
            }
            saved={isSaved('finance:portfolio')}
          />
        ) : null;
      case 'knowledgeLearning':
        return showFinance ? (
          <KnowledgeLearningWidget
            book={learningBook}
            onOpenSource={() => {
              void trackDigestEvent(historyUserKey, {
                type: 'open',
                section: 'knowledge-learning',
                itemId: 'knowledge:book',
                title: learningBook.title,
                topic: 'knowledge',
                url: learningBook.sourceUrl,
              });
            }}
            onToggleSave={() =>
              handleToggleSaved({
                id: 'knowledge:book',
                type: 'BOOK',
                title: learningBook.title,
                subtitle: learningBook.readTime,
                image: learningBook.image,
                color: '#F59E0B',
                link: learningBook.sourceUrl,
              })
            }
            saved={isSaved('knowledge:book')}
          />
        ) : null;
      case 'careerProductivity':
        return showFinance ? (
          <CareerProductivityWidget
            tip={careerTip}
            onOpenSource={() => {
              void trackDigestEvent(historyUserKey, {
                type: 'open',
                section: 'career-productivity',
                itemId: 'career:tip',
                title: careerTip.title,
                topic: 'career',
                url: careerTip.sourceUrl,
              });
            }}
            onToggleSave={() =>
              handleToggleSaved({
                id: 'career:tip',
                type: 'CAREER',
                title: careerTip.title,
                subtitle: careerTip.readTime,
                color: '#2563EB',
                link: careerTip.sourceUrl,
              })
            }
            saved={isSaved('career:tip')}
          />
        ) : null;
      case 'recommendations':
        return showNews ? (
          <RecommendationsWidget
            recommendations={recommendations}
            onOpenItem={(item) => {
              void trackDigestEvent(historyUserKey, {
                type: 'open',
                section: 'recommendations',
                itemId: `recommendation:${item.id}`,
                title: item.title,
                topic: item.interest.toLowerCase(),
                url: item.url,
              });
            }}
            onToggleSaveItem={(item) =>
              handleToggleSaved({
                id: `recommendation:${item.id}`,
                type: 'NEWS',
                title: item.title,
                subtitle: item.subtitle,
                color: '#16A34A',
                link: item.url,
              })
            }
            isItemSaved={(item) => isSaved(`recommendation:${item.id}`)}
          />
        ) : null;
      default:
        return null;
    }
  };

  const orderedWidgets = widgetOrder
    .map((widgetKey) => ({ widgetKey, node: renderWidget(widgetKey) }))
    .filter((entry) => Boolean(entry.node));

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <HomeTopBar
        onNotifications={() => navigation?.navigate?.('NotificationSchedule', { context: 'app' })}
        onSettings={() => navigation?.navigate?.('Settings')}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <GreetingSection userName={displayName} readingTimeMinutes={readingTimeMinutes} />

        <DigestTabBar
          tabs={digestTabs.map((tab) => tab.label)}
          selectedTab={digestTabs.find((tab) => tab.value === selectedTab)?.label ?? selectedTab}
          onTabSelect={(label) => {
            const matched = digestTabs.find((tab) => tab.label === label);
            setSelectedTab(matched?.value ?? 'Digest');
          }}
        />

        {loadError && (
          <TouchableOpacity
            style={[
              styles.errorBanner,
              { backgroundColor: isDark ? '#3F1D24' : '#FEF2F2', borderColor: isDark ? '#7F1D1D' : '#FECACA' },
            ]}
            onPress={() => loadDigestData(selectedTab, true)}
          >
            <Ionicons name="alert-circle" size={18} color={colors.error} />
            <Text style={[styles.errorBannerText, { color: isDark ? '#FECACA' : colors.error }]} numberOfLines={2}>
              {loadError}
            </Text>
            <Text style={styles.errorRetryText}>Retry</Text>
          </TouchableOpacity>
        )}

        {orderedWidgets.map((entry) => (
          <React.Fragment key={entry.widgetKey}>{entry.node}</React.Fragment>
        ))}

        {showFinanceEmpty && selectedTab === 'Finance' && (
          <View style={styles.emptySection}>
            <Ionicons name="briefcase-outline" size={32} color={colors.textMuted} />
            <Text style={styles.emptySectionText}>
              No financial assets selected. Add assets in Settings to see market data here.
            </Text>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: palette.textMuted }]}>{scheduleSummary}</Text>
        </View>
      </ScrollView>

      <Modal visible={locationPickerVisible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: palette.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>{t('home.weatherLocations')}</Text>
              <TouchableOpacity onPress={() => setLocationPickerVisible(false)}>
                <Ionicons name="close" size={22} color={palette.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.selectedRow}>
              {weatherLocations.map((location) => (
                <TouchableOpacity
                  key={location}
                  style={styles.selectedChip}
                  onPress={() => handleRemoveLocation(location)}
                >
                  <Text style={styles.selectedChipText}>{location}</Text>
                  <Ionicons name="close-circle" size={14} color={palette.textMuted} />
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.searchRow, { borderColor: palette.border }]}>
              <Ionicons name="search" size={16} color={palette.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: palette.textPrimary }]}
                placeholder={t('home.searchCity')}
                placeholderTextColor={palette.textMuted}
                value={locationQuery}
                onChangeText={setLocationQuery}
                onSubmitEditing={handleConfirmTypedLocation}
                returnKeyType="done"
                autoCapitalize="words"
              />
              <TouchableOpacity
                style={[styles.searchAddButton, !canAddTypedLocation && styles.searchAddButtonDisabled]}
                onPress={handleConfirmTypedLocation}
                disabled={!canAddTypedLocation}
              >
                <Text
                  style={[
                    styles.searchAddButtonText,
                    !canAddTypedLocation && styles.searchAddButtonTextDisabled,
                  ]}
                >
                  {t('home.add')}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              {availableLocations.map((location) => (
                <TouchableOpacity
                  key={location}
                  style={styles.locationItem}
                  onPress={() => handleSelectLocation(location)}
                >
                  <Text style={[styles.locationItemText, { color: palette.textPrimary }]}>{location}</Text>
                  <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                </TouchableOpacity>
              ))}
              {availableLocations.length === 0 && canAddTypedLocation && normalizedLocationQuery.length > 0 && (
                <TouchableOpacity style={styles.locationItem} onPress={handleConfirmTypedLocation}>
                  <Text style={[styles.locationItemText, { color: palette.textPrimary }]}>
                    {t('home.add')} "{normalizedLocationQuery}"
                  </Text>
                  <Ionicons name="checkmark-circle-outline" size={18} color={colors.primary} />
                </TouchableOpacity>
              )}
              {availableLocations.length === 0 && !canAddTypedLocation && normalizedLocationQuery.length > 0 && (
                <Text style={[styles.emptyLocationText, { color: palette.textMuted }]}>
                  {queryAlreadySelected
                    ? t('home.locationAlreadyAdded')
                    : weatherLocations.length >= MAX_WEATHER_LOCATIONS
                      ? t('home.maxLocationsReached')
                      : t('home.noMatchingLocations')}
                </Text>
              )}
              {availableLocations.length === 0 && normalizedLocationQuery.length === 0 && (
                <Text style={[styles.emptyLocationText, { color: palette.textMuted }]}>
                  {t('home.noMoreLocations')}
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing['5xl'],
  },
  emptySection: {
    alignItems: 'center' as const,
    paddingVertical: spacing['3xl'],
    paddingHorizontal: spacing.xl,
  },
  emptySectionText: {
    ...typography.bodyM,
    color: colors.textMuted,
    textAlign: 'center' as const,
    marginTop: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing['3xl'],
    alignItems: 'center',
  },
  footerText: {
    ...typography.bodyS,
    color: colors.textMuted,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorBannerText: {
    ...typography.bodyS,
    color: colors.error,
    flex: 1,
    marginLeft: spacing.sm,
  },
  errorRetryText: {
    ...typography.bodyS,
    fontWeight: '700',
    color: colors.primary,
    marginLeft: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    maxHeight: '78%',
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  selectedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.md,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginRight: spacing.xs,
    marginBottom: spacing.xs,
  },
  selectedChipText: {
    ...typography.bodyS,
    color: colors.primary,
    marginRight: spacing.xs,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyM,
    color: colors.textPrimary,
    paddingVertical: spacing.sm,
    marginLeft: spacing.sm,
  },
  searchAddButton: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
  },
  searchAddButtonDisabled: {
    backgroundColor: colors.border,
  },
  searchAddButtonText: {
    ...typography.bodyS,
    color: colors.white,
    fontWeight: '700',
  },
  searchAddButtonTextDisabled: {
    color: colors.textMuted,
  },
  modalList: {
    flex: 1,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  locationItemText: {
    ...typography.bodyM,
    color: colors.textPrimary,
  },
  emptyLocationText: {
    ...typography.bodyS,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});

export default HomeScreen;
