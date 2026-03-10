import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity } from 'react-native';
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
import {
  mockTasks,
  mockBook,
  mockCareerTip,
  mockDigestTabs,
} from '../../data/mockData';
import { fetchMarketSnapshot } from '../../services/marketService';
import {
  fetchDigestSignals,
  fetchRecommendations,
  fetchSocialPulse,
} from '../../services/digestService';
import { fetchAggregatedWeather } from '../../services/weatherService';
import { getCurrentUserProfile, getPreferredDisplayName } from '../../services/authService';
import { fetchConnectedEmails, fetchUnreadMessages } from '../../services/integrationService';
import type { Email, Portfolio, Recommendation, Signal, SocialPulse, UnreadMessage, Weather } from '../../types';

interface HomeScreenProps {
  navigation: any;
}

const LOCATION_POOL = ['Ljubljana', 'London', 'New York', 'Tokyo', 'Singapore', 'Berlin', 'Sydney'];

const FALLBACK_WEATHER: Weather[] = [
  {
    location: 'Ljubljana',
    temp: 72,
    unit: 'F',
    condition: 'Partly Cloudy',
    description: 'Averaged from 1 source.',
    icon: '⛅',
    sourceCount: 1,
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

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const [displayName, setDisplayName] = useState('there');
  const [selectedTab, setSelectedTab] = useState<'Digest' | 'News' | 'Finance' | 'Social apps'>('Digest');
  const [portfolio, setPortfolio] = useState<Portfolio>(FALLBACK_PORTFOLIO);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [socialPulse, setSocialPulse] = useState<SocialPulse>(FALLBACK_SOCIAL);
  const [emails, setEmails] = useState<Email[]>([]);
  const [unreadMessages, setUnreadMessages] = useState<UnreadMessage[]>([]);
  const [weatherLocations, setWeatherLocations] = useState<string[]>(['Ljubljana', 'London']);
  const [weatherCards, setWeatherCards] = useState<Weather[]>(FALLBACK_WEATHER);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDigestData = async (tab: 'Digest' | 'News' | 'Finance' | 'Social apps') => {
    setIsRefreshing(true);
    try {
      const [marketData, signalData, socialData, recommendationData, weatherData, emailData, unreadData] = await Promise.all([
        fetchMarketSnapshot(),
        fetchDigestSignals(tab),
        fetchSocialPulse(),
        fetchRecommendations(),
        Promise.all(weatherLocations.map((location) => fetchAggregatedWeather(location))),
        fetchConnectedEmails(),
        fetchUnreadMessages(),
      ]);
      setPortfolio(marketData);
      setSignals(
        signalData.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          icon: item.icon,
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
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadDigestData(selectedTab);
    // selectedTab and weatherLocations intentionally drive refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTab, weatherLocations]);

  useEffect(() => {
    let mounted = true;
    const loadCurrentUser = async () => {
      const user = await getCurrentUserProfile();
      if (mounted) {
        setDisplayName(getPreferredDisplayName(user));
      }
    };
    loadCurrentUser();
    return () => {
      mounted = false;
    };
  }, []);

  const handleAddLocation = () => {
    if (weatherLocations.length >= 5) {
      return;
    }
    const next = LOCATION_POOL.find((location) => !weatherLocations.includes(location));
    if (!next) {
      return;
    }
    setWeatherLocations((prev) => [...prev, next]);
  };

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
              onRefresh={() => loadDigestData(selectedTab)}
              refreshing={isRefreshing}
            />
            <MorningBriefingWidget />
            <ThreeThingsWidget items={signals} />
            <RecommendationsWidget recommendations={recommendations} />
          </>
        )}

        {showSocial && (
          <>
            <UpcomingTasksWidget tasks={mockTasks} onViewAll={() => {}} />
            <EmailSummariesWidget emails={emails} />
            <UnreadMessagesWidget messages={unreadMessages} />
            <SocialPulseWidget socialPulse={socialPulse} />
          </>
        )}

        {showFinance && (
          <>
            <FinanceWidget portfolio={portfolio} />
            <KnowledgeLearningWidget book={mockBook} />
            <CareerProductivityWidget tip={mockCareerTip} />
          </>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Updates every Wednesday just for you
          </Text>
        </View>
      </ScrollView>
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
});

export default HomeScreen;
