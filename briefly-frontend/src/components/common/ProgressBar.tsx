import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';

interface ProgressBarProps {
  step: number;
  totalSteps: number;
  label?: string;
  showPercentage?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  step,
  totalSteps,
  label,
  showPercentage = false,
}) => {
  const { palette } = useAppPalette();
  const progress = (step / totalSteps) * 100;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: palette.textSecondary }]}>
          {label || `Step ${step}: Visual Discovery`}
        </Text>
        <Text style={styles.step}>
          {showPercentage ? `${Math.round(progress)}%` : `${step}/${totalSteps}`}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: palette.surfaceAlt }]}>
        <View style={[styles.fill, { width: `${progress}%` }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  label: {
    ...typography.bodyS,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  step: {
    ...typography.bodyS,
    fontWeight: '600',
    color: colors.primary,
  },
  track: {
    height: 6,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
  },
});
