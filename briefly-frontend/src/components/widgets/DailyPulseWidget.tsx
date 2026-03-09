import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card } from '../common';
import type { Weather } from '../../types';

interface DailyPulseWidgetProps {
  weather: Weather;
}

export const DailyPulseWidget: React.FC<DailyPulseWidgetProps> = ({ weather }) => {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionTitle}>Daily Pulse</Text>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveBadgeText}>LIVE</Text>
        </View>
      </View>
      <Card>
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
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weatherIcon: {
    fontSize: 36,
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
});
