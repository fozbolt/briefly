import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, ProgressBar, Toggle } from '../../components/common';
import {
  getUtilitySocialPreferences,
  setUtilitySocialPreferences,
  type UtilitySocialPreferences,
} from '../../services/preferencesService';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type UtilitySocialScreenProps = NativeStackScreenProps<RootStackParamList, 'UtilitySocial'>;

export const UtilitySocialScreen: React.FC<UtilitySocialScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const [dailyJobTips, setDailyJobTips] = useState(true);
  const [linkedInNewsletter, setLinkedInNewsletter] = useState(false);
  const [calendarSummaries, setCalendarSummaries] = useState(true);
  const [taskAggregator, setTaskAggregator] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadPreferences = async () => {
      try {
        const prefs = await getUtilitySocialPreferences();
        if (mounted) {
          setDailyJobTips(prefs.dailyJobTips);
          setLinkedInNewsletter(prefs.linkedInNewsletter);
          setCalendarSummaries(prefs.calendarSummaries);
          setTaskAggregator(prefs.taskAggregator);
        }
      } catch {
        // Keep default values on error
      }
    };
    loadPreferences();
    return () => {
      mounted = false;
    };
  }, []);

  const persistPreferences = async (prefs: UtilitySocialPreferences) => {
    try {
      await setUtilitySocialPreferences(prefs);
    } catch {
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('settings.saveFailed', {
          defaultValue: 'We could not save this change right now.',
        })
      );
    }
  };

  const handleToggleDailyJobTips = () => {
    const next = !dailyJobTips;
    setDailyJobTips(next);
    persistPreferences({ dailyJobTips: next, linkedInNewsletter, calendarSummaries, taskAggregator });
  };

  const handleToggleLinkedInNewsletter = () => {
    const next = !linkedInNewsletter;
    setLinkedInNewsletter(next);
    persistPreferences({ dailyJobTips, linkedInNewsletter: next, calendarSummaries, taskAggregator });
  };

  const handleToggleCalendarSummaries = () => {
    const next = !calendarSummaries;
    setCalendarSummaries(next);
    persistPreferences({ dailyJobTips, linkedInNewsletter, calendarSummaries: next, taskAggregator });
  };

  const handleToggleTaskAggregator = () => {
    const next = !taskAggregator;
    setTaskAggregator(next);
    persistPreferences({ dailyJobTips, linkedInNewsletter, calendarSummaries, taskAggregator: next });
  };

  const handleComplete = () => {
    navigation.navigate('SetupComplete');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      {/* Header */}
      <View
        style={[
          styles.headerContainer,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
      >
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>{t('setup.utilitySocial.title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Progress */}
        <ProgressBar
          step={3}
          totalSteps={3}
          label={t('setup.utilitySocial.step')}
          showPercentage
        />

        {/* Heading */}
        <Text style={[styles.heading, { color: palette.textPrimary }]}>{t('setup.utilitySocial.heading')}</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {t('setup.utilitySocial.subtitle')}
        </Text>

        {/* Top Social Mentions */}
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>{t('setup.utilitySocial.topSocialMentions')}</Text>

        {/* Twitter Row */}
        <TouchableOpacity style={styles.row} activeOpacity={0.7}>
          <View style={[styles.rowIcon, { backgroundColor: '#1DA1F220' }]}>
            <Ionicons name="logo-twitter" size={20} color="#1DA1F2" />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{t('setup.utilitySocial.twitterKeywords')}</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]} numberOfLines={1}>
              {t('setup.utilitySocial.twitterKeywordsSubtitle')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: palette.divider }]} />

        {/* LinkedIn Row */}
        <TouchableOpacity style={styles.row} activeOpacity={0.7}>
          <View style={[styles.rowIcon, { backgroundColor: '#0A66C220' }]}>
            <Ionicons name="logo-linkedin" size={20} color="#0A66C2" />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{t('setup.utilitySocial.linkedinConnections')}</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]} numberOfLines={1}>
              {t('setup.utilitySocial.linkedinConnectionsSubtitle')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
        </TouchableOpacity>

        {/* Career & Productivity */}
        <Text style={[styles.sectionTitle, { marginTop: spacing['2xl'], color: palette.textPrimary }]}>
          {t('setup.utilitySocial.careerProductivity')}
        </Text>

        {/* Daily Job Tips */}
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight }]}>
            <Ionicons name="briefcase-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{t('setup.utilitySocial.dailyJobTips')}</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              {t('setup.utilitySocial.dailyJobTipsSubtitle')}
            </Text>
          </View>
          <Toggle value={dailyJobTips} onToggle={handleToggleDailyJobTips} />
        </View>

        <View style={[styles.divider, { backgroundColor: palette.divider }]} />

        {/* LinkedIn Newsletter Sync */}
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight }]}>
            <Ionicons name="mail-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{t('setup.utilitySocial.linkedinNewsletter')}</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              {t('setup.utilitySocial.linkedinNewsletterSubtitle')}
            </Text>
          </View>
          <Toggle
            value={linkedInNewsletter}
            onToggle={handleToggleLinkedInNewsletter}
          />
        </View>

        {/* Personal Productivity */}
        <Text style={[styles.sectionTitle, { marginTop: spacing['2xl'], color: palette.textPrimary }]}>
          {t('setup.utilitySocial.personalProductivity')}
        </Text>

        {/* Calendar Summaries */}
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight }]}>
            <Ionicons name="calendar-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{t('setup.utilitySocial.calendarSummaries')}</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              {t('setup.utilitySocial.calendarSummariesSubtitle')}
            </Text>
          </View>
          <Toggle
            value={calendarSummaries}
            onToggle={handleToggleCalendarSummaries}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: palette.divider }]} />

        {/* Task Aggregator */}
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight }]}>
            <Ionicons name="checkmark-circle-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{t('setup.utilitySocial.taskAggregator')}</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              {t('setup.utilitySocial.taskAggregatorSubtitle')}
            </Text>
          </View>
          <Toggle
            value={taskAggregator}
            onToggle={handleToggleTaskAggregator}
          />
        </View>
      </ScrollView>

      {/* Bottom Action */}
      <View
        style={[
          styles.bottomContainer,
          { backgroundColor: palette.surface, borderTopColor: palette.divider },
        ]}
      >
        <Button
          title={t('setup.utilitySocial.completeSetup')}
          onPress={handleComplete}
          variant="primary"
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backButton: {
    padding: spacing.xs,
    width: 44,
  },
  headerTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  heading: {
    ...typography.headingL,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodyL,
    color: colors.textSecondary,
    marginBottom: spacing['2xl'],
    lineHeight: 24,
  },
  sectionTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: spacing.md,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  rowContent: {
    flex: 1,
    marginRight: spacing.md,
  },
  rowTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  rowSubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginLeft: 52,
  },
  bottomContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

export default UtilitySocialScreen;
