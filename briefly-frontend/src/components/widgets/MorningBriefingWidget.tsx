import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '../../theme';
import { Card, Chip } from '../common';

export const MorningBriefingWidget: React.FC = () => {
  const today = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).toUpperCase();

  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionTitle}>Morning Briefing</Text>
        <Text style={styles.sectionDate}>{today}</Text>
      </View>
      <Card>
        <Text style={styles.statusLabel}>STATUS REPORT</Text>
        <Text style={styles.briefingHeading}>Ready for your day?</Text>
        <Text style={styles.briefingBody}>
          You have 3 meetings and 5 tasks pending. Traffic is light on your commute to the office.
        </Text>
        <View style={styles.chipRow}>
          <Chip label="Good visibility" />
          <Chip label="No commute" />
        </View>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  sectionDate: {
    ...typography.label,
    color: colors.textMuted,
  },
  statusLabel: {
    ...typography.label,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  briefingHeading: {
    ...typography.headingM,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  briefingBody: {
    ...typography.bodyM,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
