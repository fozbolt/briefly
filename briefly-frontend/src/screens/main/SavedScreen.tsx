import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import {
  getSavedItems,
  removeSavedItems,
  type SavedDigestItem,
} from '../../services/savedItemsService';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/types';

type SavedScreenProps = BottomTabScreenProps<MainTabParamList, 'Saved'>;

function translateSavedType(
  t: TFunction,
  type: string
): string {
  if (type === 'NEWS') return t('saved.news');
  if (type === 'QUOTE') return t('saved.quotes');
  if (type === 'DAILY FACT') return t('saved.facts');
  if (type === 'EMAIL DIGEST') return t('saved.emails');
  return type;
}

function matchesFilter(item: SavedDigestItem, filter: string): boolean {
  if (filter === 'All') return true;
  if (filter === 'News') return item.type === 'NEWS';
  if (filter === 'Quotes') return item.type === 'QUOTE';
  if (filter === 'Facts') return item.type === 'DAILY FACT';
  if (filter === 'Emails') return item.type === 'EMAIL DIGEST';
  return true;
}

export const SavedScreen: React.FC<SavedScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { palette } = useAppPalette();
  const filterTabs = [
    { id: 'All', label: t('saved.all') },
    { id: 'News', label: t('saved.news') },
    { id: 'Quotes', label: t('saved.quotes') },
    { id: 'Facts', label: t('saved.facts') },
    { id: 'Emails', label: t('saved.emails') },
  ];
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [savedItems, setSavedItems] = useState<SavedDigestItem[]>([]);

  const loadItems = useCallback(async () => {
    const items = await getSavedItems();
    setSavedItems(items);
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    const unsubscribe = navigation?.addListener?.('focus', loadItems);
    return unsubscribe;
  }, [navigation, loadItems]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return savedItems
      .filter((item) => matchesFilter(item, selectedFilter))
      .filter((item) => {
        if (!query) return true;
        return (
          item.title.toLowerCase().includes(query) ||
          item.type.toLowerCase().includes(query) ||
          (item.author?.toLowerCase().includes(query) ?? false) ||
          (item.subtitle?.toLowerCase().includes(query) ?? false)
        );
      });
  }, [savedItems, searchQuery, selectedFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleRemoveSelected = async () => {
    const next = await removeSavedItems(selectedIds);
    setSavedItems(next);
    setSelectedIds([]);
    setEditMode(false);
  };

  const handleRemoveSingle = async (id: string) => {
    const next = await removeSavedItems([id]);
    setSavedItems(next);
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  };

  const renderCheckbox = (id: string) => {
    if (!editMode) return null;
    const checked = selectedIds.includes(id);
    return (
      <TouchableOpacity style={styles.checkbox} onPress={() => toggleSelect(id)}>
        <Ionicons
          name={checked ? 'checkbox' : 'square-outline'}
          size={22}
          color={checked ? colors.primary : palette.textMuted}
        />
      </TouchableOpacity>
    );
  };

  const renderCard = (item: SavedDigestItem) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.card, shadows.card, { backgroundColor: palette.surface }]}
      activeOpacity={editMode ? 0.7 : 1}
      onPress={editMode ? () => toggleSelect(item.id) : item.link ? () => Linking.openURL(item.link ?? '') : undefined}
    >
      {item.type === 'NEWS' && item.image ? (
        <View style={styles.newsCardRow}>
          {renderCheckbox(item.id)}
          <Image
            source={{ uri: item.image }}
            style={[styles.thumbnail, { backgroundColor: palette.surfaceAlt }]}
          />
          <View style={styles.newsCardContent}>
            <View style={styles.typeLabelRow}>
              <View style={[styles.typeDot, { backgroundColor: item.color }]} />
              <Text style={[styles.typeLabel, { color: item.color }]}>
                {translateSavedType(t, item.type)} {item.readTime ? `\u2022 ${item.readTime}` : ''}
              </Text>
            </View>
            <Text style={[styles.cardTitle, { color: palette.textPrimary }]} numberOfLines={2}>
              {item.title}
            </Text>
            {item.savedAt ? <Text style={[styles.savedAtText, { color: palette.textMuted }]}>{item.savedAt}</Text> : null}
          </View>
        </View>
      ) : (
        <>
          {renderCheckbox(item.id)}
          <View style={styles.typeLabelRow}>
            <View style={[styles.typeDot, { backgroundColor: item.color }]} />
            <Text style={[styles.typeLabel, { color: item.color }]}>
              {translateSavedType(t, item.type)}
            </Text>
          </View>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            {item.title}
          </Text>
          {item.author && <Text style={[styles.quoteAuthor, { color: palette.textSecondary }]}>{'\u2014'} {item.author}</Text>}
          {item.subtitle && <Text style={[styles.cardSubtitle, { color: palette.textSecondary }]}>{item.subtitle}</Text>}
          {item.tags && (
            <View style={styles.tagsRow}>
              {item.tags.map((tag) => (
                <View
                  key={tag}
                  style={[
                    styles.tagChip,
                    { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.tagChipText, { color: palette.textSecondary }]}>{tag}</Text>
                </View>
              ))}
            </View>
          )}
          {item.savedAt ? <Text style={[styles.savedAtText, { color: palette.textMuted }]}>{item.savedAt}</Text> : null}
        </>
      )}

      {!editMode && (
        <TouchableOpacity style={styles.cardActionAbsolute} onPress={() => handleRemoveSingle(item.id)}>
          <Ionicons name="trash-outline" size={20} color={palette.textMuted} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.topBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
      >
        <TouchableOpacity style={styles.topBarButton} onPress={() => navigation?.goBack?.()}>
          <Ionicons name="arrow-back" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: palette.textPrimary }]}>{t('saved.title')}</Text>
        <TouchableOpacity
          style={styles.topBarButton}
          onPress={() => {
            setSearchVisible((value) => !value);
            setSearchQuery('');
          }}
        >
          <Ionicons
            name={searchVisible ? 'close' : 'search-outline'}
            size={24}
            color={palette.textPrimary}
          />
        </TouchableOpacity>
      </View>

      {searchVisible && (
        <View
          style={[
            styles.searchBar,
            { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
          ]}
        >
          <Ionicons name="search" size={18} color={palette.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: palette.textPrimary }]}
            placeholder={t('saved.searchPlaceholder')}
            placeholderTextColor={palette.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={palette.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[
          styles.filterTabsScroll,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
        contentContainerStyle={styles.filterTabsContent}
      >
        {filterTabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.filterTab,
              {
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border,
              },
              selectedFilter === tab.id && styles.filterTabActive,
            ]}
            onPress={() => setSelectedFilter(tab.id)}
          >
            <Text
              style={[
                styles.filterTabText,
                { color: palette.textSecondary },
                selectedFilter === tab.id && styles.filterTabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.recentlyHeader}>
        <Text style={[styles.recentlyLabel, { color: palette.textMuted }]}>
          {editMode ? t('saved.selected', { count: selectedIds.length }) : t('saved.recentlySaved')}
        </Text>
        <TouchableOpacity
          onPress={() => {
            setEditMode((value) => !value);
            setSelectedIds([]);
          }}
        >
          <Text style={styles.editMultiText}>
            {editMode ? t('saved.cancel') : t('saved.editMulti')}
          </Text>
        </TouchableOpacity>
      </View>

      {editMode && selectedIds.length > 0 && (
        <View style={styles.deleteBar}>
          <TouchableOpacity style={styles.deleteButton} onPress={handleRemoveSelected}>
            <Ionicons name="trash-outline" size={18} color={colors.white} />
            <Text style={styles.deleteButtonText}>
              {t('saved.removeItems', { count: selectedIds.length })}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredItems.map((item) => renderCard(item))}
        {filteredItems.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>{t('saved.noItemsFound')}</Text>
            <Text style={[styles.emptySubtitle, { color: palette.textSecondary }]}>
              {t('saved.noItemsSubtitle')}
            </Text>
          </View>
        )}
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
  cardActionAbsolute: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    padding: spacing.xs,
  },
  quoteAuthor: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.xs,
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundAlt,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyM,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
    paddingVertical: spacing.xs,
  },
  checkbox: {
    marginRight: spacing.md,
    justifyContent: 'center',
  },
  deleteBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.error,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  deleteButtonText: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.white,
    marginLeft: spacing.sm,
  },
  emptyState: {
    paddingVertical: spacing['3xl'],
    alignItems: 'center',
  },
  emptyTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 260,
  },
});

export default SavedScreen;
