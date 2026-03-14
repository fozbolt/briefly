import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing } from '../../theme';
import { Card, Chip } from '../common';
import { useAppPalette } from '../../theme/useAppPalette';

interface MorningBriefingWidgetProps {
  onToggleSave?: () => void;
  saved?: boolean;
  heading?: string;
  body?: string;
  primaryChipLabel?: string;
  secondaryChipLabel?: string;
  onSecondaryChipPress?: () => void;
}

export const MorningBriefingWidget: React.FC<MorningBriefingWidgetProps> = ({
  onToggleSave,
  saved = false,
  heading = 'Ready for your day?',
  body = 'You have 3 meetings and 5 tasks pending. Traffic is light on your commute to the office.',
  primaryChipLabel = 'Good visibility',
  secondaryChipLabel = 'No commute',
  onSecondaryChipPress,
}) => {
  const { palette } = useAppPalette();
  const { t, i18n } = useTranslation();
  const today = new Date().toLocaleDateString(i18n.language || 'en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).toUpperCase();
  const resolvedHeading = heading === 'Ready for your day?' ? t('widgets.readyForDay') : heading;
  const resolvedBody =
    body === 'You have 3 meetings and 5 tasks pending. Traffic is light on your commute to the office.'
      ? t('widgets.defaultBriefingBody')
      : body;
  const resolvedPrimaryChip =
    primaryChipLabel === 'Good visibility' ? t('widgets.goodVisibility') : primaryChipLabel;
  const resolvedSecondaryChip =
    secondaryChipLabel === 'No commute' ? t('widgets.noCommute') : secondaryChipLabel;

  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          {t('widgets.morningBriefing')}
        </Text>
        <View style={styles.titleActions}>
          <Text style={[styles.sectionDate, { color: palette.textMuted }]}>{today}</Text>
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
      </View>
      <Card>
        <Text style={styles.statusLabel}>{t('widgets.statusReport')}</Text>
        <Text style={[styles.briefingHeading, { color: palette.textPrimary }]}>{resolvedHeading}</Text>
        <Text style={[styles.briefingBody, { color: palette.textSecondary }]}>{resolvedBody}</Text>
        <View style={styles.chipRow}>
          <Chip label={resolvedPrimaryChip} />
          <Chip
            label={resolvedSecondaryChip}
            onPress={onSecondaryChipPress}
            selected={Boolean(onSecondaryChipPress)}
            color={onSecondaryChipPress ? colors.primary : undefined}
          />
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
  titleActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  sectionDate: {
    ...typography.label,
    color: colors.textMuted,
  },
  saveButton: {
    marginLeft: spacing.sm,
    padding: spacing.xs,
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
