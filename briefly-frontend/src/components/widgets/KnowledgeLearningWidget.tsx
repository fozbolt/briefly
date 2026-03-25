import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Book } from '../../types';
import { useAppPalette } from '../../theme/useAppPalette';
import { translateReadTimeText } from '../../utils/uiLabels';

interface KnowledgeLearningWidgetProps {
  book: Book;
  onToggleSave?: () => void;
  saved?: boolean;
  onOpenSource?: () => void;
}

export const KnowledgeLearningWidget: React.FC<KnowledgeLearningWidgetProps> = React.memo(({
  book,
  onToggleSave,
  saved = false,
  onOpenSource,
}) => {
  const { palette } = useAppPalette();
  const { t } = useTranslation();
  const handleOpenSource = () => {
    onOpenSource?.();
    if (!book.sourceUrl) {
      return;
    }
    Linking.openURL(book.sourceUrl).catch(() => {});
  };

  return (
    <View style={styles.section}>
      <SectionHeader title={t('widgets.knowledge')} />
      <TouchableOpacity
        activeOpacity={book.sourceUrl ? 0.85 : 1}
        onPress={handleOpenSource}
        disabled={!book.sourceUrl}
      >
        <Card>
        <View style={styles.headerRow}>
          <Text style={styles.bookRecLabel}>{t('widgets.bookRec')}</Text>
          {onToggleSave && (
            <TouchableOpacity
              onPress={(event) => {
                event.stopPropagation();
                onToggleSave();
              }}
              style={styles.saveButton}
            >
              <Ionicons
                name={saved ? 'heart' : 'heart-outline'}
                size={18}
                color={saved ? '#EF4444' : colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.bookRow}>
          <Image
            source={{ uri: book.image }}
            style={[styles.bookImage, { backgroundColor: palette.surfaceAlt }]}
          />
          <View style={styles.bookInfo}>
            <Text style={[styles.bookTitle, { color: palette.textPrimary }]}>{book.title}</Text>
            <Text style={[styles.bookReadTime, { color: palette.textSecondary }]}>
              {translateReadTimeText(t, book.readTime)}
            </Text>
          </View>
        </View>
        </Card>
      </TouchableOpacity>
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
    marginBottom: spacing.md,
  },
  bookRecLabel: {
    ...typography.label,
    color: colors.warning,
  },
  saveButton: {
    padding: spacing.xs,
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bookImage: {
    width: 60,
    height: 85,
    borderRadius: borderRadius.sm,
    marginRight: spacing.md,
    backgroundColor: colors.backgroundAlt,
  },
  bookInfo: {
    flex: 1,
  },
  bookTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  bookReadTime: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
});
