import React, { useEffect, useMemo, useState } from 'react';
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
import { mockBook, mockCareerTip, mockDigestTabs } from '../../data/mockData';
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
  setWeatherLocations,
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
  fetchDailyWisdom,
  fetchRandomFact,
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

const FALLBACK_WEATHER: Weather[] = [
  {
    location: 'Ljubljana',
    temp: 22,
    unit: 'C',
    condition: 'Partly Cloudy',
    description: 'Averaged from 2 sources.',
    icon: '⛅',
    sourceCount: 2,
  },
];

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

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const [displayName, setDisplayName] = useState('there');
  const [historyUserKey, setHistoryUserKey] = useState('guest');
  const [selectedTab, setSelectedTab] = useState<'Digest' | 'News' | 'Finance' | 'Social apps'>('Digest');
  const [portfolio, setPortfolio] = useState<Portfolio>(FALLBACK_PORTFOLIO);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [socialPulse, setSocialPulse] = useState<SocialPulse>(FALLBACK_SOCIAL);
  const [emails, setEmails] = useState<Email[]>([]);
  const [unreadMessages, setUnreadMessages] = useState<UnreadMessage[]>([]);
  const [tasks, setTasks] = useState<Task[]>(FALLBACK_TASKS);
  const [weatherLocations, setWeatherLocationsState] = useState<string[]>(['Ljubljana', 'London']);
  const [temperatureUnit, setTemperatureUnitState] = useState<TemperatureUnit>('C');
  const [selectedPortfolioSymbols, setSelectedPortfolioSymbols] = useState<string[]>([]);
  const [focusAreaNames, setFocusAreaNames] = useState<string[]>([]);
  const [scheduleSummary, setScheduleSummary] = useState('Updates daily at 08:30 AM');
  const [weatherCards, setWeatherCards] = useState<Weather[]>(FALLBACK_WEATHER);
  const [morningBriefing, setMorningBriefing] =
    useState<MorningBriefingData>(FALLBACK_MORNING_BRIEFING);
  const [personalizedNewsSections, setPersonalizedNewsSections] =
    useState<PersonalizedNewsSection[]>([]);
  const [wisdom, setWisdom] = useState<WisdomQuote>(FALLBACK_WISDOM);
  const [randomFact, setRandomFact] = useState<RandomFactItem>(FALLBACK_FACT);
  const [showWisdomWidget, setShowWisdomWidget] = useState(true);
  const [showFactWidget, setShowFactWidget] = useState(true);
  const [learningBook, setLearningBook] = useState<Book>(mockBook);
  const [careerTip, setCareerTip] = useState<CareerTip>(mockCareerTip);
  const [savedItemIds, setSavedItemIds] = useState<string[]>([]);
  const [locationPickerVisible, setLocationPickerVisible] = useState(false);
  const [locationQuery, setLocationQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  const reloadSavedIds = async () => {
    const saved = await getSavedItems();
    setSavedItemIds(saved.map((item) => item.id));
  };

  const loadPreferences = async () => {
    const [unit, locations, symbols, schedule, focusAreas, quoteFact] = await Promise.all([
      getTemperatureUnit(),
      getWeatherLocations(),
      getSelectedPortfolioSymbols(),
      getDigestSchedule(),
      getFocusAreaSelections(),
      getQuoteFactPreferences(),
    ]);
    setTemperatureUnitState(unit);
    setWeatherLocationsState(locations);
    setSelectedPortfolioSymbols(symbols);
    setScheduleSummary(buildDigestScheduleSummary(schedule));
    setFocusAreaNames(focusAreas.selectedAreaIds);
    setShowWisdomWidget(quoteFact.quoteCategories.length > 0 && quoteFact.quotesPerDay > 0);
    setShowFactWidget(quoteFact.factCategories.length > 0 && quoteFact.factsPerDay > 0);
  };

  const loadDigestData = async (tab: 'Digest' | 'News' | 'Finance' | 'Social apps') => {
    setIsRefreshing(true);
    setLoadError(null);
    try {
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
        newsCategoryPreferences,
      ] =
        await Promise.all([
          fetchMarketSnapshot(selectedPortfolioSymbols),
          fetchDigestSignals(tab),
          fetchSocialPulse(),
          fetchRecommendations(),
          Promise.all(
            weatherLocations.map((location) => fetchAggregatedWeather(location, temperatureUnit))
          ),
          fetchConnectedEmails(),
          fetchUnreadMessages(),
          fetchUpcomingTasks(),
          fetchMorningBriefingData(),
          fetchPersonalizedNewsSections(),
          fetchDailyWisdom(),
          fetchRandomFact(),
          fetchFocusDrivenContent(),
          getNewsCategoryPreferences(),
        ]);

      setPortfolio(marketData);
      setSignals(
        signalData.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          icon: item.icon,
          url: item.url,
        }))
      );
      setSocialPulse({
        twitter: socialData.twitter,
        linkedin: socialData.linkedin,
      });
      const smartRecommendations = await generateRecommendedForUserByCategory(
        historyUserKey,
        newsCategoryPreferences,
        recommendationData,
      );
      setRecommendations(smartRecommendations);
      setWeatherCards(weatherData);
      setEmails(emailData);
      setUnreadMessages(unreadData);
      setTasks(taskData.length > 0 ? taskData : FALLBACK_TASKS);
      setMorningBriefing(briefingData);
      setPersonalizedNewsSections(personalizedSectionsData);
      setWisdom(wisdomData);
      setRandomFact(factData);
      setLearningBook(focusDrivenContent.book);
      setCareerTip(focusDrivenContent.careerTip);
      await recordDigestSnapshot(historyUserKey, {
        tab,
        signals: signalData.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          icon: item.icon,
          url: item.url,
        })),
        personalizedSections: personalizedSectionsData,
        recommendations: smartRecommendations,
      });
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
    if (next.length === 0) {
      return;
    }
    setWeatherLocationsState(next);
    await setWeatherLocations(next);
  };

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      await Promise.all([loadPreferences(), reloadSavedIds()]);
      const user = await getCurrentUserProfile();
      if (mounted) {
        setDisplayName(getPreferredDisplayName(user));
        setHistoryUserKey(user?.id ?? 'guest');
      }
    };
    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.('focus', () => {
      loadPreferences();
      reloadSavedIds();
    });
    return unsubscribe;
    // navigation listener intentionally set once for focus refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation]);

  useEffect(() => {
    loadDigestData(selectedTab);
    // selectedTab, weather prefs and selected symbols intentionally drive refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTab, weatherLocations, temperatureUnit, selectedPortfolioSymbols]);

  const hasFinanceInterest = selectedPortfolioSymbols.length > 0;

  const showNews = selectedTab === 'Digest' || selectedTab === 'News';
  const showFinance = (selectedTab === 'Digest' || selectedTab === 'Finance') && hasFinanceInterest;
  const showFinanceEmpty = (selectedTab === 'Digest' || selectedTab === 'Finance') && !hasFinanceInterest;
  const showSocial = selectedTab === 'Digest' || selectedTab === 'Social apps';

  return (
    <SafeAreaView style={styles.safeArea}>
      <HomeTopBar
        onNotifications={() => navigation?.navigate?.('NotificationSchedule', { context: 'app' })}
        onSettings={() => navigation?.navigate?.('Settings')}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <GreetingSection userName={displayName} />

        <DigestTabBar
          tabs={mockDigestTabs}
          selectedTab={selectedTab}
          onTabSelect={(tab) => setSelectedTab(tab as 'Digest' | 'News' | 'Finance' | 'Social apps')}
        />

        {loadError && (
          <TouchableOpacity style={styles.errorBanner} onPress={() => loadDigestData(selectedTab)}>
            <Ionicons name="alert-circle" size={18} color={colors.error} />
            <Text style={styles.errorBannerText} numberOfLines={2}>
              {loadError}
            </Text>
            <Text style={styles.errorRetryText}>Retry</Text>
          </TouchableOpacity>
        )}

        {showNews && (
          <>
            <DailyPulseWidget
              weatherCards={weatherCards}
              canAddLocation={weatherLocations.length < MAX_WEATHER_LOCATIONS}
              onAddLocation={handleAddLocation}
              onRefresh={() => loadDigestData(selectedTab)}
              refreshing={isRefreshing}
            />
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
            {showWisdomWidget && <DailyWisdomWidget wisdom={wisdom} />}
            {showFactWidget && <RandomFactWidget fact={randomFact} />}
          </>
        )}

        {showSocial && (
          <>
            <UpcomingTasksWidget
              tasks={tasks}
              onViewAll={() => {}}
            />
            <EmailSummariesWidget
              emails={emails}
              onToggleSave={() =>
                handleToggleSaved({
                  id: 'widget:email-summaries',
                  type: 'EMAIL DIGEST',
                  title: 'Smart Email Summaries',
                  subtitle: emails[0]?.title ?? 'Inbox summaries',
                  color: '#1D4ED8',
                })
              }
              saved={isSaved('widget:email-summaries')}
            />
            <UnreadMessagesWidget
              messages={unreadMessages}
              onToggleSave={() =>
                handleToggleSaved({
                  id: 'widget:unread-messages',
                  type: 'SOCIAL',
                  title: 'Unread Messages',
                  subtitle: unreadMessages[0]?.preview ?? 'Unread messages summary',
                  color: '#0EA5E9',
                })
              }
              saved={isSaved('widget:unread-messages')}
            />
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
          </>
        )}

        {showFinance && (
          <>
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
          </>
        )}

        {showFinanceEmpty && selectedTab === 'Finance' && (
          <View style={styles.emptySection}>
            <Ionicons name="briefcase-outline" size={32} color={colors.textMuted} />
            <Text style={styles.emptySectionText}>
              No financial assets selected. Add assets in Settings to see market data here.
            </Text>
          </View>
        )}

        {showNews && (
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
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>{scheduleSummary}</Text>
        </View>
      </ScrollView>

      <Modal visible={locationPickerVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Weather Locations</Text>
              <TouchableOpacity onPress={() => setLocationPickerVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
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
                  <Ionicons name="close-circle" size={14} color={colors.textMuted} />
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.searchRow}>
              <Ionicons name="search" size={16} color={colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search city"
                placeholderTextColor={colors.textMuted}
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
                  Add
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
                  <Text style={styles.locationItemText}>{location}</Text>
                  <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                </TouchableOpacity>
              ))}
              {availableLocations.length === 0 && canAddTypedLocation && normalizedLocationQuery.length > 0 && (
                <TouchableOpacity style={styles.locationItem} onPress={handleConfirmTypedLocation}>
                  <Text style={styles.locationItemText}>Add "{normalizedLocationQuery}"</Text>
                  <Ionicons name="checkmark-circle-outline" size={18} color={colors.primary} />
                </TouchableOpacity>
              )}
              {availableLocations.length === 0 && !canAddTypedLocation && normalizedLocationQuery.length > 0 && (
                <Text style={styles.emptyLocationText}>
                  {queryAlreadySelected
                    ? 'Location already added.'
                    : weatherLocations.length >= MAX_WEATHER_LOCATIONS
                      ? 'Maximum of 5 locations reached.'
                      : 'No matching locations found.'}
                </Text>
              )}
              {availableLocations.length === 0 && normalizedLocationQuery.length === 0 && (
                <Text style={styles.emptyLocationText}>No more locations available.</Text>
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
