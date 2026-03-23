import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Signal } from '../../types';
import { useAppPalette } from '../../theme/useAppPalette';

interface ThreeThingsWidgetProps {
  items: Signal[];
  onToggleSaveItem?: (item: Signal) => void;
  isItemSaved?: (item: Signal) => boolean;
  onOpenItem?: (item: Signal) => void;
}

export const ThreeThingsWidget: React.FC<ThreeThingsWidgetProps> = React.memo(({
  items,
  onToggleSaveItem,
  isItemSaved,
  onOpenItem,
}) => {
  const { palette } = useAppPalette();
  const { t } = useTranslation();
  const isUnavailableItem = (item: Signal): boolean =>
    item.title.trim().toLowerCase() === 'live feeds are currently unavailable';
  const handleOpenItem = (item: Signal) => {
    onOpenItem?.(item);
    if (!item.url) {
      return;
    }
    Linking.openURL(item.url).catch(() => {});
  };

  return (
    <View style={styles.section}>
      <SectionHeader title={t('widgets.threeThings')} />
      {items.map((item) => (
        <TouchableOpacity
          key={item.id}
          activeOpacity={item.url ? 0.85 : 1}
          onPress={() => handleOpenItem(item)}
          disabled={!item.url}
        >
          <Card style={styles.signalCard}>
            <View style={styles.signalRow}>
              <Text style={styles.signalIcon}>{item.icon}</Text>
              <View style={styles.signalInfo}>
                <View style={styles.titleRow}>
                  <Text style={[styles.signalTitle, { color: palette.textPrimary }]}>{item.title}</Text>
                  {onToggleSaveItem && !isUnavailableItem(item) && (
                    <TouchableOpacity
                      onPress={(event) => {
                        event.stopPropagation();
                        onToggleSaveItem(item);
                      }}
                      style={styles.saveButton}
                    >
                      <Ionicons
                        name={isItemSaved?.(item) ? 'heart' : 'heart-outline'}
                        size={18}
                        color={isItemSaved?.(item) ? '#EF4444' : colors.textMuted}
                      />
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={[styles.signalDesc, { color: palette.textSecondary }]} numberOfLines={2}>
                  {item.description}
                </Text>
              </View>
            </View>
          </Card>
        </TouchableOpacity>
      ))}
    </View>
  );
});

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
});
