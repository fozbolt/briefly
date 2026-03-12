import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';

interface GreetingSectionProps {
  userName: string;
  readingTimeMinutes?: number;
}

const getGreeting = (t: (key: string) => string): string => {
  const hour = new Date().getHours();
  if (hour < 12) return t('greeting.morning');
  if (hour < 18) return t('greeting.afternoon');
  return t('greeting.evening');
};

const getFormattedDate = (language: string): string => {
  const now = new Date();
  return now.toLocaleDateString(language, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
};

export const GreetingSection: React.FC<GreetingSectionProps> = ({
  userName,
  readingTimeMinutes,
}) => {
  const { t, i18n } = useTranslation();
  const { palette } = useAppPalette();

  return (
    <View style={styles.greetingSection}>
      <Text style={[styles.greetingText, { color: palette.textPrimary }]}>
        {getGreeting(t)}, {userName}
      </Text>
      <Text style={[styles.dateText, { color: palette.textSecondary }]}>
        {getFormattedDate(i18n.language || 'en')}
      </Text>
      {typeof readingTimeMinutes === 'number' && readingTimeMinutes > 0 && (
        <Text style={[styles.readingTimeText, { color: palette.textMuted }]}>
          {t('greeting.readingTime', { minutes: readingTimeMinutes })}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  greetingSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  greetingText: {
    ...typography.headingL,
    color: colors.textPrimary,
  },
  dateText: {
    ...typography.bodyM,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  readingTimeText: {
    ...typography.bodyS,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});
