import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { CareerTip } from '../../types';

interface CareerProductivityWidgetProps {
  tip: CareerTip;
}

export const CareerProductivityWidget: React.FC<CareerProductivityWidgetProps> = ({ tip }) => {
  return (
    <View style={styles.section}>
      <SectionHeader title="Career & Productivity" />
      <Card>
        <View style={styles.proTipBadge}>
          <Text style={styles.proTipBadgeText}>{tip.tag}</Text>
        </View>
        <Text style={styles.careerTitle}>{tip.title}</Text>
        <Text style={styles.careerReadTime}>{tip.readTime}</Text>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  proTipBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
    marginBottom: spacing.md,
  },
  proTipBadgeText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  careerTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  careerReadTime: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
});
