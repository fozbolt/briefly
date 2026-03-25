import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Portfolio } from '../../types';
import { useAppPalette } from '../../theme/useAppPalette';

interface FinanceWidgetProps {
  portfolio: Portfolio;
  onToggleSave?: () => void;
  saved?: boolean;
}

export const FinanceWidget: React.FC<FinanceWidgetProps> = React.memo(({
  portfolio,
  onToggleSave,
  saved = false,
}) => {
  const { palette } = useAppPalette();
  const { t } = useTranslation();
  const totalColor =
    portfolio.change.startsWith('-')
      ? colors.error
      : portfolio.change.startsWith('+')
        ? colors.success
        : colors.textPrimary;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <SectionHeader title={t('finance.sectionTitle')} />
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
        <Text style={[styles.portfolioLabel, { color: palette.textMuted }]}>
          {t('finance.trackedAssets')}
        </Text>
        <Text style={[styles.portfolioTotal, { color: totalColor }]}>{portfolio.total}</Text>
        <View style={[styles.stockDivider, { backgroundColor: palette.divider }]} />
        {portfolio.stocks.map((stock, index) => (
          <View
            key={stock.name}
            style={[
              styles.stockRow,
              index < portfolio.stocks.length - 1 && styles.stockBorder,
              index < portfolio.stocks.length - 1 ? { borderBottomColor: palette.divider } : null,
            ]}
          >
            <Text style={[styles.stockName, { color: palette.textPrimary }]}>{stock.name}</Text>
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
});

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
    ...typography.headingS,
    color: colors.textPrimary,
    marginBottom: spacing.md,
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
