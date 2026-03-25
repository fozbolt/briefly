import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { CareerTip } from '../../types';
import { useAppPalette } from '../../theme/useAppPalette';
import { translateReadTimeText, translateUiLabel } from '../../utils/uiLabels';

interface CareerProductivityWidgetProps {
  tip: CareerTip;
  onToggleSave?: () => void;
  saved?: boolean;
  onOpenSource?: () => void;
}

export const CareerProductivityWidget: React.FC<CareerProductivityWidgetProps> = React.memo(({
  tip,
  onToggleSave,
  saved = false,
  onOpenSource,
}) => {
  const { isDark, palette } = useAppPalette();
  const { t } = useTranslation();
  const handleOpenSource = () => {
    onOpenSource?.();
    if (!tip.sourceUrl) {
      return;
    }
    Linking.openURL(tip.sourceUrl).catch(() => {});
  };

  return (
    <View style={styles.section}>
      <SectionHeader title={t('widgets.career')} />
      <TouchableOpacity
        activeOpacity={tip.sourceUrl ? 0.85 : 1}
        onPress={handleOpenSource}
        disabled={!tip.sourceUrl}
      >
        <Card>
        <View style={styles.topRow}>
          <View
            style={[
              styles.proTipBadge,
              { backgroundColor: isDark ? palette.surfaceAlt : '#E3F2FD' },
            ]}
          >
            <Text style={styles.proTipBadgeText}>{translateUiLabel(t, tip.tag)}</Text>
          </View>
          {onToggleSave && (
            <TouchableOpacity
              onPress={(event) => {
                event.stopPropagation();
                onToggleSave();
              }}
              style={styles.saveButton}
            >
              <Ionicons
                name={saved ? 'heart' : 'heart-outline'}
                size={18}
                color={saved ? '#EF4444' : colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>
        <Text style={[styles.careerTitle, { color: palette.textPrimary }]}>{tip.title}</Text>
        <Text style={[styles.careerReadTime, { color: palette.textSecondary }]}>
          {translateReadTimeText(t, tip.readTime)}
        </Text>
        </Card>
      </TouchableOpacity>
    </View>
  );
});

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
});
