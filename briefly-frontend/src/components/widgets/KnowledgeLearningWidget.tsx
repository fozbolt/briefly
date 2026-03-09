import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Book } from '../../types';

interface KnowledgeLearningWidgetProps {
  book: Book;
}

export const KnowledgeLearningWidget: React.FC<KnowledgeLearningWidgetProps> = ({ book }) => {
  return (
    <View style={styles.section}>
      <SectionHeader title="Knowledge & Learning" />
      <Card>
        <Text style={styles.bookRecLabel}>BOOK REC</Text>
        <View style={styles.bookRow}>
          <Image
            source={{ uri: book.image }}
            style={styles.bookImage}
          />
          <View style={styles.bookInfo}>
            <Text style={styles.bookTitle}>{book.title}</Text>
            <Text style={styles.bookReadTime}>{book.readTime}</Text>
          </View>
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
  bookRecLabel: {
    ...typography.label,
    color: colors.warning,
    marginBottom: spacing.md,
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
