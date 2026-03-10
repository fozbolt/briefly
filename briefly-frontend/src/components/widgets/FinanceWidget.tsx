import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Portfolio } from '../../types';

interface FinanceWidgetProps {
  portfolio: Portfolio;
  onToggleSave?: () => void;
  saved?: boolean;
}

export const FinanceWidget: React.FC<FinanceWidgetProps> = ({
  portfolio,
  onToggleSave,
  saved = false,
}) => {
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <SectionHeader title="Finance & Economy" />
        {onToggleSave && (
          <TouchableOpacity onPress={onToggleSave} style={styles.saveButton}>
            <Ionicons
              name={saved ? 'heart' : 'heart-outline'}
              size={18}
              color={saved ? '#EF4444' : colors.textMuted}
            />
          </TouchableOpacity>
        )}
      </View>
      <Card>
        <Text style={styles.portfolioLabel}>YOUR PORTFOLIO</Text>
        <Text style={styles.portfolioTotal}>{portfolio.total}</Text>
        <View style={styles.portfolioChangeRow}>
          <View style={styles.changeBadge}>
            <Ionicons name="trending-up" size={14} color={colors.success} />
            <Text style={styles.changeBadgeText}>{portfolio.change}</Text>
          </View>
        </View>
        <View style={styles.stockDivider} />
        {portfolio.stocks.map((stock, index) => (
          <View
            key={stock.name}
            style={[styles.stockRow, index < portfolio.stocks.length - 1 && styles.stockBorder]}
          >
            <Text style={styles.stockName}>{stock.name}</Text>
            <Text
              style={[
                styles.stockChange,
                { color: stock.positive ? colors.success : colors.error },
              ]}
            >
              {stock.change}
            </Text>
          </View>
        ))}
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  saveButton: {
    marginTop: -spacing.xs,
    padding: spacing.xs,
  },
  portfolioLabel: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  portfolioTotal: {
    ...typography.headingXL,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  portfolioChangeRow: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  changeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  changeBadgeText: {
    ...typography.bodyS,
    fontWeight: '600',
    color: colors.success,
    marginLeft: spacing.xs,
  },
  stockDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginBottom: spacing.md,
  },
  stockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  stockBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  stockName: {
    ...typography.bodyM,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  stockChange: {
    ...typography.bodyM,
    fontWeight: '600',
  },
});
