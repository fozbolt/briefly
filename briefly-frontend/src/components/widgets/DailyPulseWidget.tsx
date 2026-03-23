import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card } from '../common';
import type { Weather } from '../../types';
import { useAppPalette } from '../../theme/useAppPalette';
import { translateWeatherCondition, translateWeatherDescription } from '../../utils/uiLabels';

interface DailyPulseWidgetProps {
  weatherCards: Weather[];
  canAddLocation: boolean;
  onAddLocation: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  onToggleSaveWeather?: (weather: Weather) => void;
  isWeatherSaved?: (weather: Weather) => boolean;
}

export const DailyPulseWidget: React.FC<DailyPulseWidgetProps> = React.memo(({
  weatherCards,
  canAddLocation,
  onAddLocation,
  onRefresh,
  refreshing = false,
  onToggleSaveWeather,
  isWeatherSaved,
}) => {
  const { isDark, palette } = useAppPalette();
  const { t } = useTranslation();

  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>{t('widgets.dailyPulse')}</Text>
        {onRefresh && (
          <TouchableOpacity
            style={[
              styles.refreshButton,
              {
                borderColor: isDark ? palette.border : colors.primary,
                backgroundColor: isDark ? palette.surface : colors.white,
              },
            ]}
            onPress={onRefresh}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <View style={styles.refreshContent}>
                <Ionicons name="refresh" size={14} color={colors.primary} />
                <Text style={styles.refreshButtonText}>{t('widgets.refresh')}</Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.weatherCardsRow}
      >
        {weatherCards.map((weather) => (
          <Card key={weather.location ?? weather.condition} style={styles.weatherCard}>
            <View style={styles.weatherHeader}>
              <Text style={[styles.weatherLocation, { color: palette.textMuted }]}>
                {weather.location ?? t('widgets.location')}
              </Text>
              {onToggleSaveWeather && (
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={() => onToggleSaveWeather(weather)}
                >
                  <Ionicons
                    name={isWeatherSaved?.(weather) ? 'heart' : 'heart-outline'}
                    size={18}
                    color={isWeatherSaved?.(weather) ? '#EF4444' : colors.textMuted}
                  />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.weatherRow}>
              <Text style={styles.weatherIcon}>{weather.icon}</Text>
              <View style={styles.weatherInfo}>
                <Text style={[styles.weatherTemp, { color: palette.textPrimary }]}>
                  {weather.temp}{'\u00B0'}{weather.unit}
                </Text>
                <Text style={[styles.weatherDesc, { color: palette.textSecondary }]}>
                  {translateWeatherCondition(t, weather.condition)}. {translateWeatherDescription(t, weather.description)}
                </Text>
              </View>
            </View>
          </Card>
        ))}

        <TouchableOpacity
          style={[
            styles.addLocationCard,
            {
              borderColor: palette.border,
              backgroundColor: palette.surface,
            },
            !canAddLocation && styles.addLocationCardDisabled,
          ]}
          onPress={onAddLocation}
          disabled={!canAddLocation}
        >
          <Text style={styles.addLocationPlus}>+</Text>
          <Text style={[styles.addLocationText, { color: palette.textSecondary }]}>
            {canAddLocation ? t('widgets.addLocation') : t('widgets.maxLocations')}
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
  refreshButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    minWidth: 110,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  refreshContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  refreshButtonText: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '700',
    marginLeft: spacing.xs,
  },
  weatherHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  weatherCardsRow: {
    paddingRight: spacing.md,
  },
  weatherCard: {
    width: 280,
    maxWidth: '85%',
    marginRight: spacing.sm,
  },
  weatherLocation: {
    ...typography.label,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
  saveButton: {
    padding: spacing.xs,
  },
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weatherIcon: {
    fontSize: 34,
    marginRight: spacing.md,
  },
  weatherInfo: {
    flex: 1,
  },
  weatherTemp: {
    ...typography.headingM,
    color: colors.textPrimary,
  },
  weatherDesc: {
    ...typography.bodyM,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addLocationCard: {
    width: 140,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: colors.white,
  },
  addLocationCardDisabled: {
    opacity: 0.5,
  },
  addLocationPlus: {
    fontSize: 28,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  addLocationText: {
    ...typography.bodyS,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
