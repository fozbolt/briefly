import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Book } from '../../types';

interface KnowledgeLearningWidgetProps {
  book: Book;
  onToggleSave?: () => void;
  saved?: boolean;
}

export const KnowledgeLearningWidget: React.FC<KnowledgeLearningWidgetProps> = ({
  book,
  onToggleSave,
  saved = false,
}) => {
  return (
    <View style={styles.section}>
      <SectionHeader title="Knowledge & Learning" />
      <Card>
        <View style={styles.headerRow}>
          <Text style={styles.bookRecLabel}>BOOK REC</Text>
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
        {book.sourceUrl && (
          <TouchableOpacity onPress={() => Linking.openURL(book.sourceUrl ?? '')} style={styles.linkButton}>
            <Text style={styles.linkText}>Open source</Text>
            <Ionicons name="open-outline" size={14} color={colors.primary} />
          </TouchableOpacity>
        )}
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
  linkButton: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  linkText: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '600',
    marginRight: spacing.xs,
  },
});
