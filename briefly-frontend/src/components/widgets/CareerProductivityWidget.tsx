import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { CareerTip } from '../../types';

interface CareerProductivityWidgetProps {
  tip: CareerTip;
  onToggleSave?: () => void;
  saved?: boolean;
}

export const CareerProductivityWidget: React.FC<CareerProductivityWidgetProps> = ({
  tip,
  onToggleSave,
  saved = false,
}) => {
  return (
    <View style={styles.section}>
      <SectionHeader title="Career & Productivity" />
      <Card>
        <View style={styles.topRow}>
          <View style={styles.proTipBadge}>
            <Text style={styles.proTipBadgeText}>{tip.tag}</Text>
          </View>
          {onToggleSave && (
            <TouchableOpacity onPress={onToggleSave} style={styles.saveButton}>
              <Ionicons
                name={saved ? 'heart' : 'heart-outline'}
                size={18}
                color={saved ? '#EF4444' : colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.careerTitle}>{tip.title}</Text>
        <Text style={styles.careerReadTime}>{tip.readTime}</Text>
        {tip.sourceUrl && (
          <TouchableOpacity onPress={() => Linking.openURL(tip.sourceUrl ?? '')} style={styles.linkButton}>
            <Text style={styles.linkText}>Open source</Text>
            <Ionicons name="open-outline" size={14} color={colors.primary} />
          </TouchableOpacity>
        )}
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  proTipBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  saveButton: {
    padding: spacing.xs,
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
  linkButton: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  linkText: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '600',
    marginRight: spacing.xs,
  },
});
