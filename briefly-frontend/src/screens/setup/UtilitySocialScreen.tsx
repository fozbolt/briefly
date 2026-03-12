import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, ProgressBar, Toggle } from '../../components/common';

interface UtilitySocialScreenProps {
  navigation: any;
}

export const UtilitySocialScreen: React.FC<UtilitySocialScreenProps> = ({ navigation }) => {
  const { isDark, palette } = useAppPalette();
  const [dailyJobTips, setDailyJobTips] = useState(true);
  const [linkedInNewsletter, setLinkedInNewsletter] = useState(false);
  const [calendarSummaries, setCalendarSummaries] = useState(true);
  const [taskAggregator, setTaskAggregator] = useState(true);

  const handleComplete = () => {
    navigation.navigate('GoogleOAuth');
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
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>Onboarding Progress</Text>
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
          label="STEP 3 OF 3"
          showPercentage
        />

        {/* Heading */}
        <Text style={[styles.heading, { color: palette.textPrimary }]}>Utility & Social Settings</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Configure how we aggregate your professional feeds and personal productivity tools.
        </Text>

        {/* Top Social Mentions */}
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Top Social Mentions</Text>

        {/* Twitter Row */}
        <TouchableOpacity style={styles.row} activeOpacity={0.7}>
          <View style={[styles.rowIcon, { backgroundColor: '#1DA1F220' }]}>
            <Ionicons name="logo-twitter" size={20} color="#1DA1F2" />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Twitter / X Keywords</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]} numberOfLines={1}>
              #AI, #Web3, #ProductDesign, #SaaS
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
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>LinkedIn Connections</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]} numberOfLines={1}>
              Mentions from 1st-degree network...
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={palette.textMuted} />
        </TouchableOpacity>

        {/* Career & Productivity */}
        <Text style={[styles.sectionTitle, { marginTop: spacing['2xl'], color: palette.textPrimary }]}>
          Career & Productivity
        </Text>

        {/* Daily Job Tips */}
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight }]}>
            <Ionicons name="briefcase-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Daily Job Tips</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              Career growth insights & interview prep
            </Text>
          </View>
          <Toggle value={dailyJobTips} onToggle={() => setDailyJobTips(!dailyJobTips)} />
        </View>

        <View style={[styles.divider, { backgroundColor: palette.divider }]} />

        {/* LinkedIn Newsletter Sync */}
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight }]}>
            <Ionicons name="mail-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>LinkedIn Newsletter Sync</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              Summarize subbed newsletters
            </Text>
          </View>
          <Toggle
            value={linkedInNewsletter}
            onToggle={() => setLinkedInNewsletter(!linkedInNewsletter)}
          />
        </View>

        {/* Personal Productivity */}
        <Text style={[styles.sectionTitle, { marginTop: spacing['2xl'], color: palette.textPrimary }]}>
          Personal Productivity
        </Text>

        {/* Calendar Summaries */}
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight }]}>
            <Ionicons name="calendar-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Calendar Summaries</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              Morning brief of your upcoming meetings
            </Text>
          </View>
          <Toggle
            value={calendarSummaries}
            onToggle={() => setCalendarSummaries(!calendarSummaries)}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: palette.divider }]} />

        {/* Task Aggregator */}
        <View style={styles.row}>
          <View style={[styles.rowIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight }]}>
            <Ionicons name="checkmark-circle-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Task Aggregator</Text>
            <Text style={[styles.rowSubtitle, { color: palette.textSecondary }]}>
              Sync Notion & Linear tasks to digest
            </Text>
          </View>
          <Toggle
            value={taskAggregator}
            onToggle={() => setTaskAggregator(!taskAggregator)}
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
          title="Complete Setup  ✓"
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
