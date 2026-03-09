import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';

interface HomeTopBarProps {
  onNotifications?: () => void;
  onSettings?: () => void;
}

export const HomeTopBar: React.FC<HomeTopBarProps> = ({
  onNotifications,
  onSettings,
}) => {
  return (
    <View style={styles.topBar}>
      <View style={styles.topBarLeft}>
        <View style={styles.logoIcon}>
          <Text style={styles.logoLetter}>B</Text>
        </View>
        <Text style={styles.logoText}>Briefly</Text>
      </View>
      <View style={styles.topBarRight}>
        <TouchableOpacity style={styles.topBarButton} onPress={onNotifications}>
          <Ionicons name="notifications-outline" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.topBarButton} onPress={onSettings}>
          <Ionicons name="settings-outline" size={24} color={colors.textPrimary} />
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
  logoIcon: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.sm,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  logoLetter: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.white,
  },
  logoText: {
    ...typography.headingS,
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
