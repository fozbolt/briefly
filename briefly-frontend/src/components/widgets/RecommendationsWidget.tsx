import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card } from '../common';
import type { Recommendation } from '../../types';
import { useAppPalette } from '../../theme/useAppPalette';
import { translateUiLabel } from '../../utils/uiLabels';

interface RecommendationsWidgetProps {
  recommendations: Recommendation[];
  onToggleSaveItem?: (item: Recommendation) => void;
  isItemSaved?: (item: Recommendation) => boolean;
  onOpenItem?: (item: Recommendation) => void;
}

export const RecommendationsWidget: React.FC<RecommendationsWidgetProps> = React.memo(({
  recommendations,
  onToggleSaveItem,
  isItemSaved,
  onOpenItem,
}) => {
  const { isDark, palette } = useAppPalette();
  const { t } = useTranslation();
  const handleOpenRecommendation = (item: Recommendation) => {
    onOpenItem?.(item);
    const { url } = item;
    if (!url) {
      return;
    }
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          {t('widgets.recommendations')}
        </Text>
        <View
          style={[
            styles.interestBadge,
            {
              backgroundColor: isDark ? '#16331F' : '#E8F5E9',
              borderColor: isDark ? '#28553B' : 'transparent',
            },
          ]}
        >
          <Text style={styles.interestBadgeText}>{t('widgets.forYourInterests')}</Text>
        </View>
      </View>
      {recommendations.map((rec) => (
        <TouchableOpacity
          key={rec.id}
          activeOpacity={rec.url ? 0.85 : 1}
          onPress={() => handleOpenRecommendation(rec)}
          disabled={!rec.url}
        >
          <Card style={styles.recCard}>
            <View style={styles.recTopRow}>
              <View
                style={[
                  styles.recInterestTag,
                  { backgroundColor: isDark ? palette.surfaceAlt : colors.primaryLight },
                ]}
              >
                <Text style={styles.recInterestTagText}>{translateUiLabel(t, rec.interest)}</Text>
              </View>
              {onToggleSaveItem && (
                <TouchableOpacity
                  onPress={(event) => {
                    event.stopPropagation();
                    onToggleSaveItem(rec);
                  }}
                  style={styles.saveButton}
                >
                  <Ionicons
                    name={isItemSaved?.(rec) ? 'heart' : 'heart-outline'}
                    size={18}
                    color={isItemSaved?.(rec) ? '#EF4444' : colors.textMuted}
                  />
                </TouchableOpacity>
              )}
            </View>
            <Text style={[styles.recTitle, { color: palette.textPrimary }]}>{rec.title}</Text>
            <Text style={[styles.recSubtitle, { color: palette.textSecondary }]} numberOfLines={2}>
              {rec.subtitle}
            </Text>
          </Card>
        </TouchableOpacity>
      ))}
    </View>
  );
});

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
    borderWidth: 1,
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
});
