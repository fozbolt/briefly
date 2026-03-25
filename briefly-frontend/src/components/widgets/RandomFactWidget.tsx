import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card } from '../common';
import type { RandomFactItem } from '../../services/wisdomFactService';
import { useAppPalette } from '../../theme/useAppPalette';

interface RandomFactWidgetProps {
  facts: RandomFactItem[];
  onToggleSaveItem?: (item: RandomFactItem, index: number) => void;
  isItemSaved?: (item: RandomFactItem, index: number) => boolean;
}

export const RandomFactWidget: React.FC<RandomFactWidgetProps> = React.memo(({
  facts,
  onToggleSaveItem,
  isItemSaved,
}) => {
  const { isDark, palette } = useAppPalette();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const cardGap = spacing.sm;
  const cardWidth = Math.max(280, width - spacing.lg * 2);
  const items = facts.length > 0 ? facts : [];

  useEffect(() => {
    if (activeIndex >= items.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, items.length]);

  if (items.length === 0) {
    return null;
  }

  const renderCard = (fact: RandomFactItem, index: number) => (
    <View key={`${fact.title}-${index}`} style={[styles.cardWrap, { width: cardWidth, marginRight: cardGap }]}>
      <Card
        style={[
          styles.factCard,
          {
            backgroundColor: isDark ? palette.surface : '#F5FAFF',
            borderColor: isDark ? palette.border : '#D9E9FD',
          },
        ]}
      >
        <View style={styles.factTopRow}>
          <View
            style={[
              styles.iconWrap,
              { backgroundColor: isDark ? palette.surfaceAlt : '#DDEBFC' },
            ]}
          >
            <Ionicons name={(fact.icon as any) || 'bulb-outline'} size={20} color={colors.primary} />
          </View>
          {onToggleSaveItem && (
            <TouchableOpacity
              style={styles.saveButton}
              onPress={() => onToggleSaveItem(fact, index)}
            >
              <Ionicons
                name={isItemSaved?.(fact, index) ? 'heart' : 'heart-outline'}
                size={18}
                color={isItemSaved?.(fact, index) ? '#EF4444' : colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.factBody}>
          <Text style={[styles.factTitle, { color: palette.textPrimary }]}>{fact.title}</Text>
          <Text style={[styles.factText, { color: palette.textSecondary }]}>{fact.body}</Text>
        </View>
      </Card>
    </View>
  );

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Ionicons name="flask-outline" size={20} color={colors.primary} />
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>{t('widgets.randomFact')}</Text>
      </View>
      {items.length === 1 ? (
        renderCard(items[0], 0)
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardWidth + cardGap}
            decelerationRate="fast"
            onMomentumScrollEnd={(event) => {
              const nextIndex = Math.round(
                event.nativeEvent.contentOffset.x / (cardWidth + cardGap)
              );
              setActiveIndex(Math.max(0, Math.min(items.length - 1, nextIndex)));
            }}
          >
            {items.map((item, index) => renderCard(item, index))}
          </ScrollView>
          <View style={styles.paginationRow}>
            {items.map((item, index) => (
              <View
                key={`${item.title}-${index}-dot`}
                style={[styles.paginationDot, index === activeIndex && styles.paginationDotActive]}
              />
            ))}
          </View>
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  cardWrap: {},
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
    backgroundColor: '#F5FAFF',
    borderWidth: 1,
    borderColor: '#D9E9FD',
  },
  factTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: '#DDEBFC',
    alignItems: 'center',
    justifyContent: 'center',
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
  paginationRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginHorizontal: 4,
  },
  paginationDotActive: {
    backgroundColor: colors.primary,
  },
  saveButton: {
    padding: spacing.xs,
  },
});
