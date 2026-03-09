import React from 'react';
import { TouchableOpacity, View, StyleSheet, Animated } from 'react-native';
import { colors } from '../../theme';

interface ToggleProps {
  value: boolean;
  onToggle: () => void;
  disabled?: boolean;
}

export const Toggle: React.FC<ToggleProps> = ({ value, onToggle, disabled = false }) => {
  return (
    <TouchableOpacity
      style={[styles.track, value && styles.trackActive, disabled && styles.trackDisabled]}
      onPress={onToggle}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <View style={[styles.thumb, value && styles.thumbActive]} />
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
  trackActive: {
    backgroundColor: colors.primary,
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
