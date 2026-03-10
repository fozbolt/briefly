import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card } from '../common';
import type { Recommendation } from '../../types';

interface RecommendationsWidgetProps {
  recommendations: Recommendation[];
  onToggleSaveItem?: (item: Recommendation) => void;
  isItemSaved?: (item: Recommendation) => boolean;
}

export const RecommendationsWidget: React.FC<RecommendationsWidgetProps> = ({
  recommendations,
  onToggleSaveItem,
  isItemSaved,
}) => {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionTitle}>Recommended just for you</Text>
        <View style={styles.interestBadge}>
          <Text style={styles.interestBadgeText}>FOR YOUR INTERESTS</Text>
        </View>
      </View>
      {recommendations.map((rec) => (
        <Card key={rec.id} style={styles.recCard}>
          <View style={styles.recTopRow}>
            <View style={styles.recInterestTag}>
              <Text style={styles.recInterestTagText}>{rec.interest}</Text>
            </View>
            {onToggleSaveItem && (
              <TouchableOpacity onPress={() => onToggleSaveItem(rec)} style={styles.saveButton}>
                <Ionicons
                  name={isItemSaved?.(rec) ? 'heart' : 'heart-outline'}
                  size={18}
                  color={isItemSaved?.(rec) ? '#EF4444' : colors.textMuted}
                />
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.recTitle}>{rec.title}</Text>
          <Text style={styles.recSubtitle} numberOfLines={2}>
            {rec.subtitle}
          </Text>
          {rec.url && (
            <TouchableOpacity onPress={() => Linking.openURL(rec.url ?? '')} style={styles.linkButton}>
              <Text style={styles.linkText}>Open article</Text>
              <Ionicons name="open-outline" size={14} color={colors.primary} />
            </TouchableOpacity>
          )}
        </Card>
      ))}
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
  interestBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  interestBadgeText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.success,
    letterSpacing: 0.5,
  },
  recCard: {
    marginBottom: spacing.sm,
  },
  recTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  recInterestTag: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  saveButton: {
    padding: spacing.xs,
  },
  recInterestTagText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  recTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  recSubtitle: {
    ...typography.bodyM,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  linkButton: {
    marginTop: spacing.sm,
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
