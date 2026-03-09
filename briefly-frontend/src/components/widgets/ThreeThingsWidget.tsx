import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Signal } from '../../types';

interface ThreeThingsWidgetProps {
  items: Signal[];
}

export const ThreeThingsWidget: React.FC<ThreeThingsWidgetProps> = ({ items }) => {
  return (
    <View style={styles.section}>
      <SectionHeader title="3 things you must know today" />
      {items.map((item) => (
        <Card key={item.id} style={styles.signalCard}>
          <View style={styles.signalRow}>
            <Text style={styles.signalIcon}>{item.icon}</Text>
            <View style={styles.signalInfo}>
              <Text style={styles.signalLabel}>{item.signal}</Text>
              <Text style={styles.signalTitle}>{item.title}</Text>
              <Text style={styles.signalDesc} numberOfLines={2}>
                {item.description}
              </Text>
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
  signalLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  signalTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  signalDesc: {
    ...typography.bodyM,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
