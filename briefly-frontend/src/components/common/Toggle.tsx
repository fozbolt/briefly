import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';

interface ToggleProps {
  value: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({ value, onToggle, disabled = false }) => {
  const { palette } = useAppPalette();

  return (
    <TouchableOpacity
      style={[
        styles.track,
        { backgroundColor: value ? colors.primary : palette.border },
        disabled && styles.trackDisabled,
      ]}
      onPress={onToggle}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <View style={[styles.thumb, { backgroundColor: palette.surface }, value && styles.thumbActive]} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  track: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.border,
    padding: 2,
    justifyContent: 'center',
  },
  trackDisabled: {
    opacity: 0.5,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  thumbActive: {
    alignSelf: 'flex-end',
  },
});
