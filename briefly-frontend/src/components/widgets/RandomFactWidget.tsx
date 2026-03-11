import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card } from '../common';
import type { RandomFactItem } from '../../services/wisdomFactService';

interface RandomFactWidgetProps {
  fact: RandomFactItem;
}

export const RandomFactWidget: React.FC<RandomFactWidgetProps> = ({ fact }) => {
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Ionicons name="flask-outline" size={20} color={colors.primary} />
        <Text style={styles.sectionTitle}>Random Fact</Text>
      </View>
      <Card style={styles.factCard}>
        <View style={styles.iconWrap}>
          <Ionicons name={(fact.icon as any) || 'bulb-outline'} size={20} color={colors.primary} />
        </View>
        <View style={styles.factBody}>
          <Text style={styles.factTitle}>{fact.title}</Text>
          <Text style={styles.factText}>{fact.body}</Text>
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
  factCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F5FAFF',
    borderWidth: 1,
    borderColor: '#D9E9FD',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: '#DDEBFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  factBody: {
    flex: 1,
  },
  factTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  factText: {
    ...typography.bodyL,
    color: colors.textSecondary,
    lineHeight: 30,
  },
});
