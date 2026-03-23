import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing } from '../../theme';
import { Card } from '../common';
import type { PersonalizedNewsItem, PersonalizedNewsSection } from '../../services/personalizedNewsService';
import { useAppPalette } from '../../theme/useAppPalette';
import { translateUiLabel } from '../../utils/uiLabels';

interface PersonalizedNewsSectionsWidgetProps {
  sections: PersonalizedNewsSection[];
  onOpenItem?: (sectionId: string, item: PersonalizedNewsItem) => void;
}

export const PersonalizedNewsSectionsWidget: React.FC<PersonalizedNewsSectionsWidgetProps> = React.memo(({
  sections,
  onOpenItem,
}) => {
  const { palette } = useAppPalette();
  const { t } = useTranslation();
  if (sections.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {sections.map((section) => (
        <View key={section.id} style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name={(section.icon as any) || 'newspaper-outline'}
              size={20}
              color={colors.primary}
            />
            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
              {translateUiLabel(t, section.title)}
            </Text>
          </View>
          {section.items.map((item) => (
            <TouchableOpacity
              key={`${section.id}-${item.id}`}
              activeOpacity={item.url ? 0.85 : 1}
              onPress={() => {
                onOpenItem?.(section.id, item);
                if (item.url) {
                  Linking.openURL(item.url).catch(() => {});
                }
              }}
              disabled={!item.url}
            >
              <Card style={styles.itemCard}>
                <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.itemSummary, { color: palette.textSecondary }]} numberOfLines={2}>
                  {item.summary}
                </Text>
                <View style={styles.metaRow}>
                  <Ionicons name="time-outline" size={13} color={colors.primary} />
                  <Text style={styles.metaText}>{t('common.minRead', { minutes: item.readMinutes })}</Text>
                </View>
              </Card>
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionBlock: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
  },
  itemCard: {
    marginBottom: spacing.sm,
  },
  itemTitle: {
    ...typography.bodyL,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  itemSummary: {
    ...typography.bodyM,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    ...typography.label,
    color: colors.primary,
    marginLeft: 4,
  },
});
