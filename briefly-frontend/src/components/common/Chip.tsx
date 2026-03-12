import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, typography, borderRadius, spacing } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  color?: string;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onPress,
  style,
  color,
}) => {
  const { isDark, palette } = useAppPalette();

  return (
    <TouchableOpacity
      style={[
        styles.chip,
        {
          borderColor: palette.border,
          backgroundColor: palette.surface,
        },
        selected && styles.chipSelected,
        selected && isDark ? { backgroundColor: palette.surfaceAlt } : null,
        color && selected ? { backgroundColor: isDark ? palette.surfaceAlt : color + '20', borderColor: color } : null,
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text
        style={[
          styles.label,
          { color: palette.textSecondary },
          selected && styles.labelSelected,
          color && selected ? { color } : null,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  chipSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  label: {
    ...typography.bodyS,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  labelSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
});
