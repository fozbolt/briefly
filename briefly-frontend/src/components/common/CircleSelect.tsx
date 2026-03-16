import React, { useEffect, useState } from 'react';
import { TouchableOpacity, Text, View, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';

interface CircleSelectProps {
  label: string;
  imageUrl?: string;
  icon?: string;
  selected?: boolean;
  onPress?: () => void;
  size?: number;
}

export const CircleSelect: React.FC<CircleSelectProps> = ({
  label,
  imageUrl,
  icon,
  selected = false,
  onPress,
  size = 80,
}) => {
  const { isDark, palette } = useAppPalette();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl, label]);

  const renderFallback = () => (
    <View
      style={[
        styles.letterFallback,
        {
          borderRadius: size / 2,
          backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : '#DBEAFE',
        },
      ]}
    >
      <Text style={[styles.letterText, { fontSize: size * 0.35 }]}>
        {(label || '').charAt(0).toUpperCase() || '?'}
      </Text>
    </View>
  );

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: size / 2 },
          { backgroundColor: palette.surfaceAlt },
          selected && styles.circleSelected,
        ]}
      >
        <View style={[styles.mediaClip, { borderRadius: size / 2 }]}>
          {imageUrl && !imgError ? (
            <Image
              source={{ uri: imageUrl }}
              style={[styles.image, { borderRadius: size / 2 }]}
              onError={() => setImgError(true)}
            />
          ) : icon ? (
            <Ionicons
              name={icon as any}
              size={size * 0.4}
              color={selected ? colors.primary : colors.textSecondary}
            />
          ) : (
            renderFallback()
          )}
        </View>
        {selected && (
          <View style={[styles.checkmark, { backgroundColor: palette.surface }]}>
            <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
          </View>
        )}
      </View>
      <Text
        style={[
          styles.label,
          { color: palette.textSecondary },
          selected && styles.labelSelected,
        ]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: 90,
    flexShrink: 0,
    marginRight: spacing.lg,
    marginBottom: spacing.md,
  },
  circle: {
    backgroundColor: colors.backgroundAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'visible',
  },
  mediaClip: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleSelected: {
    borderColor: colors.primary,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.border,
  },
  letterFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    ...typography.headingM,
    color: colors.primary,
    fontWeight: '700',
  },
  checkmark: {
    position: 'absolute',
    top: -4,
    left: -4,
    backgroundColor: colors.white,
    borderRadius: 12,
    zIndex: 2,
    elevation: 2,
  },
  label: {
    ...typography.bodyS,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  labelSelected: {
    color: colors.primary,
    fontWeight: '600',
  },
});
