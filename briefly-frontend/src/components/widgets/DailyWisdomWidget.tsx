import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../../theme';
import { Card } from '../common';
import type { WisdomQuote } from '../../services/wisdomFactService';

interface DailyWisdomWidgetProps {
  wisdom: WisdomQuote;
}

export const DailyWisdomWidget: React.FC<DailyWisdomWidgetProps> = ({ wisdom }) => {
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Ionicons name="book-outline" size={20} color={colors.primary} />
        <Text style={styles.sectionTitle}>Daily Wisdom</Text>
      </View>
      <Card>
        <Text style={styles.quoteIcon}>“</Text>
        <Text style={styles.quote}>{wisdom.quote}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.author}>{wisdom.author.toUpperCase()}</Text>
          <Text style={styles.category}>{wisdom.category.toUpperCase()}</Text>
        </View>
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
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
  },
  quoteIcon: {
    ...typography.headingL,
    color: '#B9D5FA',
    marginBottom: spacing.sm,
  },
  quote: {
    ...typography.headingM,
    color: colors.textPrimary,
    fontStyle: 'italic',
    lineHeight: 42,
    marginBottom: spacing.lg,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  author: {
    ...typography.label,
    color: colors.primary,
    letterSpacing: 1.4,
  },
  category: {
    ...typography.label,
    color: colors.textMuted,
    letterSpacing: 0.7,
  },
});
