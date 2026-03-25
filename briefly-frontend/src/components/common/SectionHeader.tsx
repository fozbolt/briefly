import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, typography, spacing } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';

interface SectionHeaderProps {
  title: string;
  actionText?: string;
  onAction?: () => void;
  subtitle?: string;
  labelStyle?: 'uppercase' | 'normal';
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  actionText,
  onAction,
  subtitle,
  labelStyle = 'normal',
}) => {
  const { palette } = useAppPalette();

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <Text
          style={[
            styles.title,
            { color: palette.textPrimary },
            labelStyle === 'uppercase' && styles.uppercase,
          ]}
        >
          {title}
        </Text>
        {subtitle && <Text style={[styles.subtitle, { color: palette.textSecondary }]}>{subtitle}</Text>}
      </View>
      {actionText && onAction && (
        <TouchableOpacity onPress={onAction}>
          <Text style={styles.action}>{actionText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  left: {
    flex: 1,
  },
  title: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  uppercase: {
    ...typography.label,
  },
  subtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
    marginTop: 2,
  },
  action: {
    ...typography.bodyM,
    color: colors.primary,
    fontWeight: '600',
  },
});
