import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { getCurrentUserProfile, getPreferredDisplayName } from '../../services/authService';
import { fetchConnectedEmails, fetchUnreadMessages } from '../../services/integrationService';
import { getSavedItems } from '../../services/savedItemsService';
import { getUserInitials } from '../../utils/profile';
import {
  getFocusAreaSelections,
  getNewsCategoryPreferences,
  getQuoteFactPreferences,
  type FocusAreaSelections,
  type NewsCategoryPreference,
  type QuoteFactPreferences,
} from '../../services/preferencesService';
import { getDigestHistory, type DigestHistoryEvent } from '../../services/digestHistoryService';
import {
  buildInsightsSnapshot,
  getDisplayLevel,
  getNextLevel,
  toTimeSaved,
} from '../../services/insightsMetricsService';
import { translateUiLabel } from '../../utils/uiLabels';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';

type InsightsScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Insights'>,
  NativeStackScreenProps<RootStackParamList>
>;

interface InterestMetric {
  id: string;
  name: string;
  percentage: number;
  color: string;
}

const INTEREST_COLORS = ['#2196F3', '#FF9800', '#009688'];

function translateLevel(
  t: TFunction,
  level: string
): string {
  if (level === 'Explorer') return t('insights.levelExplorer');
  if (level === 'Strategist') return t('insights.levelStrategist');
  if (level === 'Scholar') return t('insights.levelScholar');
  if (level === 'Mastery') return t('insights.levelMastery');
  return level;
}

function normalizeTopic(value?: string): string {
  return value?.trim().toLowerCase() ?? '';
}

function buildInterestMetrics(
  history: DigestHistoryEvent[],
  newsPreferences: NewsCategoryPreference[],
  quoteFactPreferences: QuoteFactPreferences,
  focusAreas: FocusAreaSelections
): InterestMetric[] {
  const scoreByCategory = new Map<string, { name: string; score: number }>();

  newsPreferences
    .filter((item) => item.quantity > 0)
    .forEach((item) => {
      scoreByCategory.set(item.id, {
        name: item.name,
        score: Math.max(8, item.quantity * 10),
      });
    });

  quoteFactPreferences.quoteCategories.forEach((category) => {
    const key = category.toLowerCase();
    const current = scoreByCategory.get(key);
    scoreByCategory.set(key, {
      name: category,
      score: (current?.score ?? 0) + 12,
    });
  });

  quoteFactPreferences.factCategories.forEach((category) => {
    const key = category.toLowerCase();
    const current = scoreByCategory.get(key);
    scoreByCategory.set(key, {
      name: category,
      score: (current?.score ?? 0) + 10,
    });
  });

  focusAreas.selectedAreaIds.forEach((area) => {
    const key = area.toLowerCase();
    const current = scoreByCategory.get(key);
    scoreByCategory.set(key, {
      name: area,
      score: (current?.score ?? 0) + 8,
    });
  });

  history.forEach((event) => {
    const haystack = `${normalizeTopic(event.section)} ${normalizeTopic(event.topic)} ${normalizeTopic(
      event.title
    )}`;
    scoreByCategory.forEach((entry, key) => {
      if (haystack.includes(key) || haystack.includes(entry.name.toLowerCase())) {
        const scoreDelta =
          event.type === 'snapshot' ? 1 : event.type === 'click' ? 3 : event.type === 'open' ? 4 : 6;
        entry.score += scoreDelta;
      }
    });
  });

  const ranked = [...scoreByCategory.entries()]
    .map(([id, value]) => ({ id, ...value }))
    .sort((left, right) => right.score - left.score)
    .slice(0, 3);

  if (ranked.length === 0) {
    return [
      { id: 'curiosity-news', name: 'News', percentage: 40, color: INTEREST_COLORS[0] },
      { id: 'curiosity-learning', name: 'Learning', percentage: 35, color: INTEREST_COLORS[1] },
      { id: 'curiosity-finance', name: 'Finance', percentage: 25, color: INTEREST_COLORS[2] },
    ];
  }

  const total = ranked.reduce((sum, item) => sum + item.score, 0) || 1;
  return ranked.map((item, index) => ({
    id: item.id,
    name: item.name,
    percentage: Math.max(10, Math.round((item.score / total) * 100)),
    color: INTEREST_COLORS[index] ?? '#64748B',
  }));
}

export const InsightsScreen: React.FC<InsightsScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const [displayName, setDisplayName] = useState('there');
  const [displayInitials, setDisplayInitials] = useState('BR');
  const [summariesCount, setSummariesCount] = useState(0);
  const [timeSaved, setTimeSaved] = useState('0h 00m');
  const [streak, setStreak] = useState(1);
  const [interests, setInterests] = useState<InterestMetric[]>([]);
  const [levelXp, setLevelXp] = useState(0);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const user = await getCurrentUserProfile();
      const preferredDisplayName = getPreferredDisplayName(user);
      const [emails, unread, saved, newsPreferences, quoteFactPreferences, focusAreas, history] =
        await Promise.all([
          fetchConnectedEmails(6),
          fetchUnreadMessages(6),
          getSavedItems(),
          getNewsCategoryPreferences(),
          getQuoteFactPreferences(),
          getFocusAreaSelections(),
          getDigestHistory(user?.id ?? 'guest').catch(() => []),
        ]);

      if (!mounted) return;

      const inboxCount = emails.length + unread.length;
      const snapshot = buildInsightsSnapshot({
        history,
        savedItems: saved,
        inboxCount,
        newsPreferences,
        quoteFactPreferences,
        focusAreas,
      });

      setDisplayName(preferredDisplayName);
      setDisplayInitials(getUserInitials(preferredDisplayName, user?.email));
      setSummariesCount(snapshot.summariesCount);
      setTimeSaved(toTimeSaved(snapshot.timeSavedMinutes));
      setStreak(snapshot.streak);
      setInterests(
        buildInterestMetrics(history, newsPreferences, quoteFactPreferences, focusAreas)
      );
      setLevelXp(snapshot.xp);
    };

    load();
    const unsubscribe = navigation?.addListener?.('focus', load);
    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, [navigation]);

  const xp = useMemo(() => levelXp, [levelXp]);
  const currentLevel = useMemo(() => getDisplayLevel(xp), [xp]);
  const nextLevel = useMemo(() => getNextLevel(xp), [xp]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.topBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
      >
        <View style={styles.topBarPlaceholder} />
        <Text style={[styles.topBarTitle, { color: palette.textPrimary }]}>{t('insights.title')}</Text>
        <TouchableOpacity
          style={styles.topBarButton}
          onPress={() => navigation?.navigate?.('NotificationSchedule', { context: 'app' })}
        >
          <Ionicons name="notifications-outline" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileSection}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
            ]}
          >
            <Text style={styles.avatarText}>{displayInitials}</Text>
          </View>
          <Text style={[styles.userName, { color: palette.textPrimary }]}>{displayName}</Text>
          <View style={styles.levelBadge}>
            <Ionicons name="checkmark-circle" size={16} color={colors.white} />
            <Text style={styles.levelBadgeText}>{t('insights.levelBadge')}</Text>
          </View>
        </View>

        <View style={styles.statCardsRow}>
          <View style={[styles.statCard, shadows.card, { backgroundColor: palette.surface }]}>
            <Text style={[styles.statLabel, { color: palette.textMuted }]}>{t('insights.summaries')}</Text>
            <Text style={[styles.statValue, { color: palette.textPrimary }]}>{summariesCount}</Text>
          </View>
          <View style={[styles.statCard, shadows.card, { backgroundColor: palette.surface }]}>
            <Text style={[styles.statLabel, { color: palette.textMuted }]}>{t('insights.timeSaved')}</Text>
            <Text style={[styles.statValue, { color: palette.textPrimary }]}>{timeSaved}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={[styles.streakCard, shadows.card, { backgroundColor: palette.surface }]}>
            <Text style={[styles.statLabel, { color: palette.textMuted }]}>{t('insights.streak')}</Text>
            <Text style={[styles.statValue, { color: palette.textPrimary }]}>
              {streak} {t('insights.days')}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>{t('insights.topInterests')}</Text>
          {interests.map((interest) => (
            <View key={interest.id} style={styles.interestRow}>
              <View style={[styles.interestIcon, { backgroundColor: `${interest.color}20` }]}>
                <View style={[styles.interestIconDot, { backgroundColor: interest.color }]} />
              </View>
              <View style={styles.interestInfo}>
                <View style={styles.interestNameRow}>
                  <Text style={[styles.interestName, { color: palette.textPrimary }]}>
                    {translateUiLabel(t, interest.name)}
                  </Text>
                  <Text style={[styles.interestPercentage, { color: interest.color }]}>
                    {interest.percentage}%
                  </Text>
                </View>
                <View style={[styles.progressBarBackground, { backgroundColor: palette.surfaceAlt }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${interest.percentage}%`,
                        backgroundColor: interest.color,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.curiosityHeader}>
            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>{t('insights.curiosityProgress')}</Text>
            <Text style={styles.xpText}>
              {t('insights.xpFormat', { xp })}
            </Text>
          </View>
          <View style={[styles.curiosityCard, shadows.card, { backgroundColor: palette.surface }]}>
            <View style={styles.curiosityLabelsRow}>
              <View
                style={[
                  styles.currentLevelBadge,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                ]}
              >
                <Text style={styles.currentLevelText}>{translateLevel(t, currentLevel).toUpperCase()}</Text>
              </View>
              <Text style={[styles.nextLevelText, { color: palette.textMuted }]}>
                {translateLevel(t, nextLevel)}
              </Text>
            </View>
            <View style={[styles.curiosityBarBackground, { backgroundColor: palette.surfaceAlt }]}>
              <View
                style={[
                  styles.curiosityBarFill,
                  { width: `${(xp / 1000) * 100}%` },
                ]}
              />
            </View>
            <Text style={[styles.curiosityRemainingText, { color: palette.textSecondary }]}>
              {t('insights.becomeLevel', {
                xp: Math.max(0, 1000 - xp),
                nextLevel: translateLevel(t, nextLevel),
              })}
            </Text>
          </View>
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  topBarButton: {
    padding: spacing.xs,
  },
  topBarPlaceholder: {
    width: 40,
  },
  topBarTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing['5xl'],
  },
  profileSection: {
    alignItems: 'center',
    paddingTop: spacing['3xl'],
    paddingBottom: spacing.xl,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatarText: {
    ...typography.headingXL,
    color: colors.primary,
    fontWeight: '700',
  },
  userName: {
    ...typography.headingL,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  levelBadgeText: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.white,
    marginLeft: spacing.xs,
  },
  statCardsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginHorizontal: spacing.xs,
  },
  statLabel: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  statValue: {
    ...typography.headingL,
    color: colors.textPrimary,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  streakCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
  },
  sectionTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  interestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  interestIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  interestIconDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  interestInfo: {
    flex: 1,
  },
  interestNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  interestName: {
    ...typography.bodyL,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  interestPercentage: {
    ...typography.bodyM,
    fontWeight: '700',
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  curiosityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  xpText: {
    ...typography.bodyM,
    fontWeight: '700',
    color: colors.primary,
  },
  curiosityCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
  },
  curiosityLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  currentLevelBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  currentLevelText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  nextLevelText: {
    ...typography.bodyM,
    fontWeight: '500',
    color: colors.textMuted,
  },
  curiosityBarBackground: {
    height: 8,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  curiosityBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  curiosityRemainingText: {
    ...typography.bodyS,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default InsightsScreen;
