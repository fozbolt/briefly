import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Signal } from '../../types';

interface ThreeThingsWidgetProps {
  items: Signal[];
  onToggleSaveItem?: (item: Signal) => void;
  isItemSaved?: (item: Signal) => boolean;
}

export const ThreeThingsWidget: React.FC<ThreeThingsWidgetProps> = ({
  items,
  onToggleSaveItem,
  isItemSaved,
}) => {
  const isUnavailableItem = (item: Signal): boolean =>
    item.title.trim().toLowerCase() === 'live feeds are currently unavailable';

  return (
    <View style={styles.section}>
      <SectionHeader title="3 things you must know today" />
      {items.map((item) => (
        <Card key={item.id} style={styles.signalCard}>
          <View style={styles.signalRow}>
            <Text style={styles.signalIcon}>{item.icon}</Text>
            <View style={styles.signalInfo}>
              <View style={styles.titleRow}>
                <Text style={styles.signalTitle}>{item.title}</Text>
                {onToggleSaveItem && !isUnavailableItem(item) && (
                  <TouchableOpacity onPress={() => onToggleSaveItem(item)} style={styles.saveButton}>
                    <Ionicons
                      name={isItemSaved?.(item) ? 'heart' : 'heart-outline'}
                      size={18}
                      color={isItemSaved?.(item) ? '#EF4444' : colors.textMuted}
                    />
                  </TouchableOpacity>
                )}
              </View>
              <Text style={styles.signalDesc} numberOfLines={2}>
                {item.description}
              </Text>
              {item.url && (
                <TouchableOpacity onPress={() => Linking.openURL(item.url ?? '')} style={styles.linkButton}>
                  <Text style={styles.linkText}>Read source</Text>
                  <Ionicons name="open-outline" size={14} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Card>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  signalCard: {
    marginBottom: spacing.sm,
  },
  signalRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  signalIcon: {
    fontSize: 28,
    marginRight: spacing.md,
    marginTop: 2,
  },
  signalInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  signalTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
    marginRight: spacing.sm,
  },
  saveButton: {
    padding: spacing.xs,
  },
  signalDesc: {
    ...typography.bodyM,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  linkButton: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  linkText: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '600',
    marginRight: spacing.xs,
  },
});
