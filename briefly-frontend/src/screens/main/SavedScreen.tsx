import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { mockSavedItems } from '../../data/mockData';

interface SavedScreenProps {
  navigation: any;
}

const FILTER_TABS = ['All', 'News', 'Quotes', 'Facts', 'Emails'];

export const SavedScreen: React.FC<SavedScreenProps> = ({ navigation }) => {
  const [selectedFilter, setSelectedFilter] = useState('All');

  const filteredItems = mockSavedItems.filter((item) => {
    if (selectedFilter === 'All') return true;
    if (selectedFilter === 'News') return item.type === 'NEWS';
    if (selectedFilter === 'Quotes') return item.type === 'QUOTE';
    if (selectedFilter === 'Facts') return item.type === 'DAILY FACT';
    if (selectedFilter === 'Emails') return item.type === 'EMAIL DIGEST';
    return true;
  });

  const renderNewsCard = (item: typeof mockSavedItems[0]) => (
    <View key={item.id} style={[styles.card, shadows.card]}>
      <View style={styles.newsCardRow}>
        {item.image && (
          <Image source={{ uri: item.image }} style={styles.thumbnail} />
        )}
        <View style={styles.newsCardContent}>
          <View style={styles.typeLabelRow}>
            <View style={[styles.typeDot, { backgroundColor: item.color }]} />
            <Text style={[styles.typeLabel, { color: item.color }]}>
              {item.type} {item.readTime ? `\u2022 ${item.readTime}` : ''}
            </Text>
          </View>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title}
          </Text>
          {item.savedAt ? <Text style={styles.savedAtText}>{item.savedAt}</Text> : null}
        </View>
        <TouchableOpacity style={styles.cardAction}>
          <Ionicons name="bookmark" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderQuoteCard = (item: typeof mockSavedItems[0]) => (
    <View key={item.id} style={[styles.card, shadows.card]}>
      <View style={styles.typeLabelRow}>
        <View style={[styles.typeDot, { backgroundColor: item.color }]} />
        <Text style={[styles.typeLabel, { color: item.color }]}>
          {item.type}
        </Text>
      </View>
      <Text style={styles.quoteText}>{item.title}</Text>
      {item.author && <Text style={styles.quoteAuthor}>{'\u2014'} {item.author}</Text>}
      {item.savedAt ? <Text style={styles.savedAtText}>{item.savedAt}</Text> : null}
      <TouchableOpacity style={styles.cardActionAbsolute}>
        <Ionicons name="trash-outline" size={20} color={colors.textMuted} />
      </TouchableOpacity>
    </View>
  );

  const renderEmailCard = (item: typeof mockSavedItems[0]) => (
    <View key={item.id} style={[styles.card, shadows.card]}>
      <View style={styles.typeLabelRow}>
        <View style={[styles.typeDot, { backgroundColor: item.color }]} />
        <Text style={[styles.typeLabel, { color: item.color }]}>
          {item.type}
        </Text>
      </View>
      <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
      {item.subtitle && <Text style={styles.cardSubtitle}>{item.subtitle}</Text>}
      {item.savedAt ? <Text style={styles.savedAtText}>{item.savedAt}</Text> : null}
    </View>
  );

  const renderFactCard = (item: typeof mockSavedItems[0]) => (
    <View key={item.id} style={[styles.card, shadows.card]}>
      <View style={styles.typeLabelRow}>
        <View style={[styles.typeDot, { backgroundColor: item.color }]} />
        <Text style={[styles.typeLabel, { color: item.color }]}>
          {item.type}
        </Text>
      </View>
      <Text style={styles.factText}>{item.title}</Text>
      {item.tags && (
        <View style={styles.tagsRow}>
          {item.tags.map((tag) => (
            <View key={tag} style={styles.tagChip}>
              <Text style={styles.tagChipText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}
      <TouchableOpacity style={styles.cardActionAbsolute}>
        <Ionicons name="trash-outline" size={20} color={colors.textMuted} />
      </TouchableOpacity>
    </View>
  );

  const renderItem = (item: typeof mockSavedItems[0]) => {
    switch (item.type) {
      case 'QUOTE':
        return renderQuoteCard(item);
      case 'EMAIL DIGEST':
        return renderEmailCard(item);
      case 'DAILY FACT':
        return renderFactCard(item);
      case 'NEWS':
      default:
        return renderNewsCard(item);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topBarButton} onPress={() => navigation?.goBack?.()}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Saved Items</Text>
        <TouchableOpacity style={styles.topBarButton}>
          <Ionicons name="search-outline" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterTabsScroll}
        contentContainerStyle={styles.filterTabsContent}
      >
        {FILTER_TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.filterTab, selectedFilter === tab && styles.filterTabActive]}
            onPress={() => setSelectedFilter(tab)}
          >
            <Text
              style={[
                styles.filterTabText,
                selectedFilter === tab && styles.filterTabTextActive,
              ]}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Recently Saved Header */}
      <View style={styles.recentlyHeader}>
        <Text style={styles.recentlyLabel}>RECENTLY SAVED</Text>
        <TouchableOpacity>
          <Text style={styles.editMultiText}>Edit Multi</Text>
        </TouchableOpacity>
      </View>

      {/* Saved Items List */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredItems.map((item) => renderItem(item))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  topBarButton: {
    padding: spacing.xs,
  },
  topBarTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  filterTabsScroll: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    maxHeight: 72,
  },
  filterTabsContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  filterTab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.backgroundAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterTabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterTabText: {
    ...typography.bodyM,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  filterTabTextActive: {
    color: colors.white,
    fontWeight: '600',
  },
  recentlyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  recentlyLabel: {
    ...typography.label,
    color: colors.textMuted,
  },
  editMultiText: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['5xl'],
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    position: 'relative',
  },
  newsCardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.md,
    backgroundColor: colors.backgroundAlt,
    marginRight: spacing.md,
  },
  newsCardContent: {
    flex: 1,
    marginRight: spacing.sm,
  },
  typeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  typeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  typeLabel: {
    ...typography.caption,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  cardTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  cardSubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  savedAtText: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  cardAction: {
    padding: spacing.xs,
  },
  cardActionAbsolute: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    padding: spacing.xs,
  },
  quoteText: {
    ...typography.bodyL,
    fontStyle: 'italic',
    color: colors.textPrimary,
    lineHeight: 26,
    marginBottom: spacing.sm,
  },
  quoteAuthor: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  factText: {
    ...typography.bodyM,
    color: colors.textPrimary,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tagChip: {
    backgroundColor: colors.backgroundAlt,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginRight: spacing.sm,
    marginBottom: spacing.xs,
  },
  tagChipText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
});

export default SavedScreen;
