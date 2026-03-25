import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing } from '../../theme';
import { Card } from '../common';
import type { WisdomQuote } from '../../services/wisdomFactService';
import { useAppPalette } from '../../theme/useAppPalette';
import { translateUiLabel } from '../../utils/uiLabels';

interface DailyWisdomWidgetProps {
  wisdomItems: WisdomQuote[];
  onToggleSaveItem?: (item: WisdomQuote, index: number) => void;
  isItemSaved?: (item: WisdomQuote, index: number) => boolean;
}

export const DailyWisdomWidget: React.FC<DailyWisdomWidgetProps> = React.memo(({
  wisdomItems,
  onToggleSaveItem,
  isItemSaved,
}) => {
  const { isDark, palette } = useAppPalette();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const cardGap = spacing.sm;
  const cardWidth = Math.max(280, width - spacing.lg * 2);
  const items = wisdomItems.length > 0 ? wisdomItems : [];

  useEffect(() => {
    if (activeIndex >= items.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, items.length]);

  if (items.length === 0) {
    return null;
  }

  const renderCard = (wisdom: WisdomQuote, index: number) => (
    <View key={`${wisdom.author}-${index}`} style={[styles.cardWrap, { width: cardWidth, marginRight: cardGap }]}>
      <Card>
        <View style={styles.cardTopRow}>
          <Text style={[styles.quoteIcon, { color: isDark ? '#5B7DAA' : '#B9D5FA' }]}>“</Text>
          {onToggleSaveItem && (
            <TouchableOpacity
              style={styles.saveButton}
              onPress={() => onToggleSaveItem(wisdom, index)}
            >
              <Ionicons
                name={isItemSaved?.(wisdom, index) ? 'heart' : 'heart-outline'}
                size={18}
                color={isItemSaved?.(wisdom, index) ? '#EF4444' : colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>
        <Text style={[styles.quote, { color: palette.textPrimary }]}>{wisdom.quote}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.author}>{wisdom.author.toUpperCase()}</Text>
          <Text style={[styles.category, { color: palette.textMuted }]}>
            {translateUiLabel(t, wisdom.category).toUpperCase()}
          </Text>
        </View>
      </Card>
    </View>
  );

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Ionicons name="book-outline" size={20} color={colors.primary} />
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>{t('widgets.dailyWisdom')}</Text>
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
                key={`${item.author}-${index}-dot`}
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
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  quoteIcon: {
    ...typography.headingL,
    color: '#B9D5FA',
    marginBottom: spacing.sm,
  },
  saveButton: {
    padding: spacing.xs,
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
});
