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

function localizeBriefingBody(body: string, language: string): string {
  const normalizedLanguage = language.toLowerCase();
  if (!normalizedLanguage.startsWith('hr')) {
    return body;
  }

  return body
    .replace(/^You have (\d+) calendar item today\./i, 'Imate $1 stavku u kalendaru danas.')
    .replace(/^You have (\d+) calendar items today\./i, 'Imate $1 stavki u kalendaru danas.')
    .replace(/\bToday:\s*/gi, 'Danas: ')
    .replace(/\bNext:\s*/gi, 'Sljedeće: ')
    .replace(
      /\bon ([A-Z][a-z]{2},\s*\d{1,2}\s*[A-Z][a-z]{2})\s+at\s+([0-9:]{4,5})/gi,
      ' ($1 u $2)'
    )
    .replace(/\.\s*Estimated drive time on your commute \((\d+)\s*min\)\./gi, '. Procijenjeno vrijeme vožnje na vašoj ruti ($1 min).')
    .replace(/\.\s*Estimated commute time based on route distance \((\d+)\s*min\)\./gi, '. Procijenjeno vrijeme putovanja prema udaljenosti rute ($1 min).')
    .replace(/\.\s*Traffic data is currently unavailable\./gi, '. Podaci o prometu trenutačno nisu dostupni.')
    .replace(/\.\s*Traffic data is currently unavailable for ([^.]+)\./gi, '. Podaci o prometu trenutačno nisu dostupni za $1.')
    .replace(/\.\s*Your calendar is clear today\./gi, '. Vaš kalendar je danas slobodan.')
    .replace(/\s+\(/g, ' (');
}

export const MorningBriefingWidget: React.FC<MorningBriefingWidgetProps> = React.memo(({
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
      : localizeBriefingBody(body, i18n.language || 'en');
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
