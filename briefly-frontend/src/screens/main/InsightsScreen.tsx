import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { mockUser } from '../../data/mockData';
import { getCurrentUserProfile, getPreferredDisplayName } from '../../services/authService';
import { fetchDigestSignals } from '../../services/digestService';
import { fetchConnectedEmails, fetchUnreadMessages } from '../../services/integrationService';
import { getSavedItems } from '../../services/savedItemsService';

interface InsightsScreenProps {
  navigation: any;
}

interface InterestMetric {
  id: string;
  name: string;
  percentage: number;
  color: string;
}

const INTEREST_COLORS = ['#2196F3', '#FF9800', '#009688'];

function toTimeSaved(totalItems: number): string {
  const minutes = Math.max(15, totalItems * 7);
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return `${hours}h ${String(rem).padStart(2, '0')}m`;
}

export const InsightsScreen: React.FC<InsightsScreenProps> = ({ navigation }) => {
  const [displayName, setDisplayName] = useState('there');
  const [summariesCount, setSummariesCount] = useState(0);
  const [timeSaved, setTimeSaved] = useState('0h 00m');
  const [streak, setStreak] = useState(1);
  const [interests, setInterests] = useState<InterestMetric[]>([]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const [user, signals, emails, unread, saved] = await Promise.all([
        getCurrentUserProfile(),
        fetchDigestSignals('Digest'),
        fetchConnectedEmails(6),
        fetchUnreadMessages(6),
        getSavedItems(),
      ]);

      if (!mounted) return;

      const totalSummaries = signals.length + emails.length + unread.length;
      setDisplayName(getPreferredDisplayName(user));
      setSummariesCount(totalSummaries);
      setTimeSaved(toTimeSaved(totalSummaries + saved.length));
      setStreak(Math.max(1, Math.min(30, saved.length + 2)));

      const top = signals.slice(0, 3);
      if (top.length > 0) {
        const weight = [45, 33, 22];
        setInterests(
          top.map((signal, index) => ({
            id: signal.id,
            name: signal.title.slice(0, 28),
            percentage: weight[index] ?? 15,
            color: INTEREST_COLORS[index] ?? '#64748B',
          }))
        );
      } else {
        setInterests([
          { id: 'i1', name: 'World News', percentage: 40, color: '#2196F3' },
          { id: 'i2', name: 'Finance', percentage: 35, color: '#FF9800' },
          { id: 'i3', name: 'Technology', percentage: 25, color: '#009688' },
        ]);
      }
    };

    load();
    const unsubscribe = navigation?.addListener?.('focus', load);
    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, [navigation]);

  const xp = useMemo(() => Math.min(1000, summariesCount * 20 + streak * 15), [summariesCount, streak]);
  const nextLevel = xp >= 700 ? 'Scholar' : 'Strategist';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topBarButton} onPress={() => navigation?.openDrawer?.()}>
          <Ionicons name="menu-outline" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Insights</Text>
        <TouchableOpacity style={styles.topBarButton}>
          <Ionicons name="notifications-outline" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileSection}>
          <Image source={{ uri: mockUser.avatar }} style={styles.avatar} />
          <Text style={styles.userName}>{displayName}</Text>
          <View style={styles.levelBadge}>
            <Ionicons name="checkmark-circle" size={16} color={colors.white} />
            <Text style={styles.levelBadgeText}>Explorer Level</Text>
          </View>
        </View>

        <View style={styles.statCardsRow}>
          <View style={[styles.statCard, shadows.card]}>
            <Text style={styles.statLabel}>SUMMARIES</Text>
            <Text style={styles.statValue}>{summariesCount}</Text>
          </View>
          <View style={[styles.statCard, shadows.card]}>
            <Text style={styles.statLabel}>TIME SAVED</Text>
            <Text style={styles.statValue}>{timeSaved}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={[styles.streakCard, shadows.card]}>
            <Text style={styles.statLabel}>STREAK</Text>
            <Text style={styles.statValue}>{streak} days</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top Interests</Text>
          {interests.map((interest) => (
            <View key={interest.id} style={styles.interestRow}>
              <View style={[styles.interestIcon, { backgroundColor: `${interest.color}20` }]}>
                <View style={[styles.interestIconDot, { backgroundColor: interest.color }]} />
              </View>
              <View style={styles.interestInfo}>
                <View style={styles.interestNameRow}>
                  <Text style={styles.interestName}>{interest.name}</Text>
                  <Text style={[styles.interestPercentage, { color: interest.color }]}>
                    {interest.percentage}%
                  </Text>
                </View>
                <View style={styles.progressBarBackground}>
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
            <Text style={styles.sectionTitle}>Curiosity Progress</Text>
            <Text style={styles.xpText}>
              {xp} / 1000 XP
            </Text>
          </View>
          <View style={[styles.curiosityCard, shadows.card]}>
            <View style={styles.curiosityLabelsRow}>
              <View style={styles.currentLevelBadge}>
                <Text style={styles.currentLevelText}>EXPLORER</Text>
              </View>
              <Text style={styles.nextLevelText}>{nextLevel}</Text>
            </View>
            <View style={styles.curiosityBarBackground}>
              <View
                style={[
                  styles.curiosityBarFill,
                  { width: `${(xp / 1000) * 100}%` },
                ]}
              />
            </View>
            <Text style={styles.curiosityRemainingText}>
              {Math.max(0, 1000 - xp)} XP away from becoming a {nextLevel}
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
    backgroundColor: colors.backgroundAlt,
    marginBottom: spacing.md,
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
