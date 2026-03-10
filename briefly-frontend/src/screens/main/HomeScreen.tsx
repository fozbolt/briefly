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
  getSelectedPortfolioSymbols,
  getTemperatureUnit,
  getWeatherLocations,
  setWeatherLocations,
  type TemperatureUnit,
} from '../../services/preferencesService';
import { fetchUpcomingTasks } from '../../services/taskService';
import {
  getSavedItems,
  toggleSavedItem,
  type SavedDigestItem,
} from '../../services/savedItemsService';
import type {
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

const FALLBACK_WEATHER: Weather[] = [
  {
    location: 'Ljubljana',
    temp: 72,
    unit: 'F',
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

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const [displayName, setDisplayName] = useState('there');
  const [selectedTab, setSelectedTab] = useState<'Digest' | 'News' | 'Finance' | 'Social apps'>('Digest');
  const [portfolio, setPortfolio] = useState<Portfolio>(FALLBACK_PORTFOLIO);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [socialPulse, setSocialPulse] = useState<SocialPulse>(FALLBACK_SOCIAL);
  const [emails, setEmails] = useState<Email[]>([]);
  const [unreadMessages, setUnreadMessages] = useState<UnreadMessage[]>([]);
  const [tasks, setTasks] = useState<Task[]>(FALLBACK_TASKS);
  const [weatherLocations, setWeatherLocationsState] = useState<string[]>(['Ljubljana', 'London']);
  const [temperatureUnit, setTemperatureUnitState] = useState<TemperatureUnit>('F');
  const [selectedPortfolioSymbols, setSelectedPortfolioSymbols] = useState<string[]>(['BTC-USD']);
  const [scheduleSummary, setScheduleSummary] = useState('Updates daily at 08:30 AM');
  const [weatherCards, setWeatherCards] = useState<Weather[]>(FALLBACK_WEATHER);
  const [savedItemIds, setSavedItemIds] = useState<string[]>([]);
  const [locationPickerVisible, setLocationPickerVisible] = useState(false);
  const [locationQuery, setLocationQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const availableLocations = useMemo(() => {
    const query = locationQuery.trim().toLowerCase();
    return LOCATION_POOL
      .filter((location) => !weatherLocations.includes(location))
      .filter((location) => (query ? location.toLowerCase().includes(query) : true));
  }, [locationQuery, weatherLocations]);

  const reloadSavedIds = async () => {
    const saved = await getSavedItems();
    setSavedItemIds(saved.map((item) => item.id));
  };

  const loadPreferences = async () => {
    const [unit, locations, symbols, schedule] = await Promise.all([
      getTemperatureUnit(),
      getWeatherLocations(),
      getSelectedPortfolioSymbols(),
      getDigestSchedule(),
    ]);
    setTemperatureUnitState(unit);
    setWeatherLocationsState(locations);
    setSelectedPortfolioSymbols(symbols);
    setScheduleSummary(buildDigestScheduleSummary(schedule));
  };

  const loadDigestData = async (tab: 'Digest' | 'News' | 'Finance' | 'Social apps') => {
    setIsRefreshing(true);
    setLoadError(null);
    try {
      const [marketData, signalData, socialData, recommendationData, weatherData, emailData, unreadData, taskData] =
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
      setRecommendations(recommendationData);
      setWeatherCards(weatherData);
      setEmails(emailData);
      setUnreadMessages(unreadData);
      setTasks(taskData.length > 0 ? taskData : FALLBACK_TASKS);
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to load digest data. Tap to retry.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleToggleSaved = async (item: SavedDigestItem) => {
    await toggleSavedItem(item);
    await reloadSavedIds();
  };

  const isSaved = (id: string): boolean => savedItemIds.includes(id);

  const handleAddLocation = () => {
    if (weatherLocations.length >= 5) {
      return;
    }
    setLocationPickerVisible(true);
  };

  const handleSelectLocation = async (location: string) => {
    if (weatherLocations.includes(location) || weatherLocations.length >= 5) {
      return;
    }
    const next = [...weatherLocations, location];
    setWeatherLocationsState(next);
    await setWeatherLocations(next);
    setLocationQuery('');
    setLocationPickerVisible(false);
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

  const showNews = selectedTab === 'Digest' || selectedTab === 'News';
  const showFinance = selectedTab === 'Digest' || selectedTab === 'Finance';
  const showSocial = selectedTab === 'Digest' || selectedTab === 'Social apps';

  return (
    <SafeAreaView style={styles.safeArea}>
      <HomeTopBar
        onNotifications={() => navigation?.navigate?.('NotificationSchedule')}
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

        <View style={styles.refreshRow}>
          <TouchableOpacity style={styles.refreshChip} onPress={() => loadDigestData(selectedTab)}>
            <Ionicons name="refresh" size={16} color={colors.primary} />
            <Text style={styles.refreshChipText}>
              {isRefreshing ? 'Refreshing...' : 'Refresh feed'}
            </Text>
          </TouchableOpacity>
        </View>

        {showNews && (
          <>
            <DailyPulseWidget
              weatherCards={weatherCards}
              canAddLocation={weatherLocations.length < 5}
              onAddLocation={handleAddLocation}
              onToggleSaveWeather={(weather) =>
                handleToggleSaved({
                  id: `weather:${weather.location ?? weather.condition}`,
                  type: 'WEATHER',
                  title: `${weather.location ?? 'Weather'} • ${weather.temp}\u00B0${weather.unit} ${weather.condition}`,
                  subtitle: weather.description,
                  color: '#0EA5E9',
                })
              }
              isWeatherSaved={(weather) => isSaved(`weather:${weather.location ?? weather.condition}`)}
            />
            <MorningBriefingWidget
              onToggleSave={() =>
                handleToggleSaved({
                  id: 'widget:morning-briefing',
                  type: 'DIGEST',
                  title: 'Morning Briefing',
                  subtitle: 'Ready for your day summary',
                  color: '#2563EB',
                })
              }
              saved={isSaved('widget:morning-briefing')}
            />
            <ThreeThingsWidget
              items={signals}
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
          </>
        )}

        {showSocial && (
          <>
            <UpcomingTasksWidget
              tasks={tasks}
              onViewAll={() => {}}
              onToggleSave={() =>
                handleToggleSaved({
                  id: 'widget:upcoming-tasks',
                  type: 'TASKS',
                  title: 'Upcoming Tasks',
                  subtitle: tasks.map((task) => `${task.title}`).join(' • '),
                  color: '#0EA5E9',
                })
              }
              saved={isSaved('widget:upcoming-tasks')}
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
                  title: `Portfolio ${portfolio.total} (${portfolio.change})`,
                  subtitle: portfolio.stocks.map((stock) => `${stock.name} ${stock.change}`).join(' • '),
                  color: '#0EA5E9',
                })
              }
              saved={isSaved('finance:portfolio')}
            />
            <KnowledgeLearningWidget
              book={mockBook}
              onToggleSave={() =>
                handleToggleSaved({
                  id: 'knowledge:book',
                  type: 'BOOK',
                  title: mockBook.title,
                  subtitle: mockBook.readTime,
                  image: mockBook.image,
                  color: '#F59E0B',
                  link: mockBook.sourceUrl,
                })
              }
              saved={isSaved('knowledge:book')}
            />
            <CareerProductivityWidget
              tip={mockCareerTip}
              onToggleSave={() =>
                handleToggleSaved({
                  id: 'career:tip',
                  type: 'CAREER',
                  title: mockCareerTip.title,
                  subtitle: mockCareerTip.readTime,
                  color: '#2563EB',
                  link: mockCareerTip.sourceUrl,
                })
              }
              saved={isSaved('career:tip')}
            />
          </>
        )}

        {showNews && (
          <RecommendationsWidget
            recommendations={recommendations}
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
              />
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
              {availableLocations.length === 0 && (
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
  refreshRow: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  refreshChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.white,
  },
  refreshChipText: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '700',
    marginLeft: spacing.xs,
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
