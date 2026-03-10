import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card } from '../common';
import type { Weather } from '../../types';

interface DailyPulseWidgetProps {
  weatherCards: Weather[];
  canAddLocation: boolean;
  onAddLocation: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export const DailyPulseWidget: React.FC<DailyPulseWidgetProps> = ({
  weatherCards,
  canAddLocation,
  onAddLocation,
  onRefresh,
  refreshing = false,
}) => {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionTitle}>Daily Pulse</Text>
        <View style={styles.actionRow}>
          {onRefresh && (
            <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
              {refreshing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={styles.refreshButtonText}>Refresh</Text>
              )}
            </TouchableOpacity>
          )}
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveBadgeText}>LIVE</Text>
          </View>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.weatherCardsRow}
      >
        {weatherCards.map((weather) => (
          <Card key={weather.location ?? weather.condition} style={styles.weatherCard}>
            <Text style={styles.weatherLocation}>{weather.location ?? 'Location'}</Text>
            <View style={styles.weatherRow}>
              <Text style={styles.weatherIcon}>{weather.icon}</Text>
              <View style={styles.weatherInfo}>
                <Text style={styles.weatherTemp}>
                  {weather.temp}{'\u00B0'}{weather.unit}
                </Text>
                <Text style={styles.weatherDesc}>
                  {weather.condition}. {weather.description}
                </Text>
              </View>
            </View>
          </Card>
        ))}

        <TouchableOpacity
          style={[styles.addLocationCard, !canAddLocation && styles.addLocationCardDisabled]}
          onPress={onAddLocation}
          disabled={!canAddLocation}
        >
          <Text style={styles.addLocationPlus}>+</Text>
          <Text style={styles.addLocationText}>
            {canAddLocation ? 'Add location' : 'Max 5 locations'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  refreshButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    marginRight: spacing.sm,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshButtonText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.error,
    marginRight: spacing.xs,
  },
  liveBadgeText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.error,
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
    marginBottom: spacing.sm,
    letterSpacing: 0.4,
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
