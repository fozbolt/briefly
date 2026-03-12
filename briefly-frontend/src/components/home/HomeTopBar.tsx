import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';

interface HomeTopBarProps {
  onNotifications?: () => void;
  onSettings?: () => void;
}

export const HomeTopBar: React.FC<HomeTopBarProps> = ({
  onNotifications,
  onSettings,
}) => {
  const { palette } = useAppPalette();

  return (
    <View style={[styles.topBar, { backgroundColor: palette.surface, borderBottomColor: palette.divider }]}>
      <View style={styles.topBarLeft}>
        <View style={styles.logoBadge}>
          <MaterialIcons name="menu-book" size={20} color="#4A6741" />
        </View>
        <Text style={[styles.logoText, { color: palette.textPrimary }]}>Briefly</Text>
      </View>
      <View style={styles.topBarRight}>
        <TouchableOpacity style={styles.topBarButton} onPress={onNotifications}>
          <Ionicons name="notifications-outline" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.topBarButton} onPress={onSettings}>
          <Ionicons name="settings-outline" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.sm,
    backgroundColor: '#F3F7F1',
    borderWidth: 1,
    borderColor: '#C9D5C1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  logoText: {
    ...typography.headingM,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topBarButton: {
    padding: spacing.xs,
    marginLeft: spacing.md,
  },
});
