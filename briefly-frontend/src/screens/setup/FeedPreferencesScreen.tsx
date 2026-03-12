import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Image,
  LayoutChangeEvent,
} from 'react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, Card, Header, ProgressBar } from '../../components/common';
import { Ionicons } from '@expo/vector-icons';
import {
  getQuoteFactPreferences,
  getNewsCategoryPreferences,
  setQuoteFactPreferences,
  setNewsCategoryPreferences,
  type NewsCategoryPreference,
} from '../../services/preferencesService';

interface CategoryItem {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  value: number;
  max: number;
  image: string;
  sourceSubreddits: string[];
}

interface FeedPreferencesScreenProps {
  navigation: any;
  route?: {
    params?: {
      source?: 'settings' | 'setup';
    };
  };
}

export const FeedPreferencesScreen: React.FC<FeedPreferencesScreenProps> = ({
  navigation,
  route,
}) => {
  const { isDark, palette } = useAppPalette();
  const openedFromSettings = route?.params?.source === 'settings';
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [sliderWidths, setSliderWidths] = useState<Record<string, number>>({});
  const [quotesPerDay, setQuotesPerDay] = useState(1);
  const [factsPerDay, setFactsPerDay] = useState(1);
  const [hasQuoteCategories, setHasQuoteCategories] = useState(false);
  const [hasFactCategories, setHasFactCategories] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadPreferences = async () => {
      const [saved, quoteFact] = await Promise.all([
        getNewsCategoryPreferences(),
        getQuoteFactPreferences(),
      ]);
      if (!mounted) {
        return;
      }
      setCategories(
        saved.map((item) => ({
          id: item.id,
          name: item.name,
          subtitle: item.subtitle,
          icon: item.icon,
          value: item.quantity,
          max: item.max,
          image: item.image,
          sourceSubreddits: item.sourceSubreddits,
        }))
      );
      setQuotesPerDay(quoteFact.quotesPerDay);
      setFactsPerDay(quoteFact.factsPerDay);
      setHasQuoteCategories(quoteFact.quoteCategories.length > 0);
      setHasFactCategories(quoteFact.factCategories.length > 0);
    };
    loadPreferences();
    return () => {
      mounted = false;
    };
  }, []);

  const totalUpdates = useMemo(
    () => categories.reduce((total, category) => total + category.value, 0),
    [categories]
  );

  const handleSliderChange = (id: string, newValue: number) => {
    setCategories((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, value: Math.max(0, Math.min(item.max, newValue)) }
          : item
      )
    );
  };

  const handleSliderTrackLayout = (id: string, event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    setSliderWidths((prev) =>
      prev[id] === nextWidth ? prev : { ...prev, [id]: nextWidth }
    );
  };

  const handleSliderTrackPress = (
    id: string,
    max: number,
    locationX: number
  ) => {
    const width = sliderWidths[id] ?? 0;
    if (width <= 0) {
      return;
    }

    const ratio = Math.max(0, Math.min(1, locationX / width));
    if (ratio <= 1 / 3) {
      handleSliderChange(id, 0);
      return;
    }
    if (ratio <= 2 / 3) {
      handleSliderChange(id, Math.round(max / 2));
      return;
    }
    handleSliderChange(id, max);
  };

  const handleIncrementTotal = () => {
    setCategories((prev) => {
      const candidates = [...prev]
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => item.value < item.max)
        .sort((left, right) => {
          if (left.item.value !== right.item.value) {
            return left.item.value - right.item.value;
          }
          return right.item.max - left.item.max;
        });
      const target = candidates[0];
      if (!target) {
        return prev;
      }
      return prev.map((item, itemIndex) =>
        itemIndex === target.index
          ? { ...item, value: Math.min(item.max, item.value + 1) }
          : item
      );
    });
  };

  const handleDecrementTotal = () => {
    setCategories((prev) => {
      const candidates = [...prev]
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => item.value > 0)
        .sort((left, right) => {
          if (left.item.value !== right.item.value) {
            return right.item.value - left.item.value;
          }
          return left.index - right.index;
        });
      const target = candidates[0];
      if (!target) {
        return prev;
      }
      return prev.map((item, itemIndex) =>
        itemIndex === target.index
          ? { ...item, value: Math.max(0, item.value - 1) }
          : item
      );
    });
  };

  const persistCategories = async () => {
    const payload: NewsCategoryPreference[] = categories.map((item) => ({
      id: item.id,
      name: item.name,
      subtitle: item.subtitle,
      icon: item.icon,
      image: item.image,
      quantity: item.value,
      max: item.max,
      sourceSubreddits: item.sourceSubreddits,
    }));
    await Promise.all([
      setNewsCategoryPreferences(payload),
      setQuoteFactPreferences({
        ...(await getQuoteFactPreferences()),
        quotesPerDay,
        factsPerDay,
      }),
    ]);
  };

  const handleNext = async () => {
    await persistCategories();
    if (openedFromSettings) {
      navigation.goBack();
      return;
    }
    navigation.navigate('UtilitySocial');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSave = async () => {
    await persistCategories();
    if (openedFromSettings) {
      navigation.goBack();
      return;
    }
    navigation.navigate('UtilitySocial');
  };

  const getSliderLabel = (value: number, max: number): string => {
    const ratio = value / max;
    if (ratio <= 0.3) return 'RARELY';
    if (ratio <= 0.7) return 'MODERATE';
    return 'FREQUENT';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={palette.surface}
      />
      <Header
        title="Feed Preferences"
        onBack={handleBack}
        rightText="Save"
        onRightPress={handleSave}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!openedFromSettings && (
          <ProgressBar
            step={2}
            totalSteps={3}
            label="PERSONALIZATION PROGRESS"
          />
        )}

        {/* Labels */}
        <View
          style={[
            styles.personalizationBadge,
            { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
          ]}
        >
          <Text style={styles.personalizationText}>PERSONALIZATION</Text>
        </View>

        {/* Heading */}
        <Text style={[styles.heading, { color: palette.textPrimary }]}>Tailor your daily digest</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Adjust the frequency of content from your favorite categories to match
          your reading habits.
        </Text>

        {/* Category Cards */}
        <View style={styles.cardsContainer}>
          {categories.map((category) => (
            <Card key={category.id} style={styles.categoryCard}>
              <View style={styles.categoryHeader}>
                <Image
                  source={{ uri: category.image }}
                  style={styles.categoryImage}
                />
                <View style={styles.categoryInfo}>
                  <Text style={[styles.categoryName, { color: palette.textPrimary }]}>{category.name}</Text>
                  <Text style={[styles.categorySubtitle, { color: palette.textSecondary }]}>
                    {category.subtitle}
                  </Text>
                </View>
                <View style={styles.categoryControls}>
                  <TouchableOpacity
                    style={[
                      styles.categoryAdjustButton,
                      { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                    ]}
                    onPress={() => handleSliderChange(category.id, category.value - 1)}
                  >
                    <Ionicons name="remove" size={16} color={colors.primary} />
                  </TouchableOpacity>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryBadgeText}>{category.value}</Text>
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.categoryAdjustButton,
                      { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                    ]}
                    onPress={() => handleSliderChange(category.id, category.value + 1)}
                  >
                    <Ionicons name="add" size={16} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Slider */}
              <View style={styles.sliderContainer}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onLayout={(event) => handleSliderTrackLayout(category.id, event)}
                  onPress={(event) =>
                    handleSliderTrackPress(
                      category.id,
                      category.max,
                      event.nativeEvent.locationX
                    )
                  }
                  >
                  <View style={[styles.sliderTrack, { backgroundColor: palette.surfaceAlt }]}>
                    <View
                      style={[
                        styles.sliderFill,
                        { width: `${(category.value / category.max) * 100}%` },
                      ]}
                    />
                    <View
                      style={[
                        styles.sliderThumb,
                        { backgroundColor: palette.surface },
                        {
                          left: `${(category.value / category.max) * 100}%`,
                        },
                      ]}
                    />
                  </View>
                </TouchableOpacity>
                <View style={styles.sliderLabels}>
                  <TouchableOpacity
                    onPress={() => handleSliderChange(category.id, 0)}
                  >
                    <Text
                      style={[
                        styles.sliderLabel,
                        { color: palette.textMuted },
                        category.value / category.max <= 0.3 &&
                          styles.sliderLabelActive,
                      ]}
                    >
                      RARELY
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      handleSliderChange(category.id, Math.round(category.max / 2))
                    }
                  >
                    <Text
                      style={[
                        styles.sliderLabel,
                        { color: palette.textMuted },
                        category.value / category.max > 0.3 &&
                          category.value / category.max <= 0.7 &&
                          styles.sliderLabelActive,
                      ]}
                    >
                      MODERATE
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleSliderChange(category.id, category.max)}
                  >
                    <Text
                      style={[
                        styles.sliderLabel,
                        { color: palette.textMuted },
                        category.value / category.max > 0.7 &&
                          styles.sliderLabelActive,
                      ]}
                    >
                      FREQUENT
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          ))}
        </View>

        {/* Total Updates Row */}
        <Card style={styles.totalCard}>
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: palette.textPrimary }]}>News updates per day</Text>
            <View style={styles.totalControls}>
              <TouchableOpacity
                style={[
                  styles.totalButton,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                ]}
                onPress={handleDecrementTotal}
              >
                <Ionicons name="remove" size={20} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.totalValue}>{totalUpdates}</Text>
              <TouchableOpacity
                style={[
                  styles.totalButton,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                ]}
                onPress={handleIncrementTotal}
              >
                <Ionicons name="add" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* Note */}
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          This is the combined total across your news categories. Quotes and
          facts are configured separately below.
        </Text>

        {(hasQuoteCategories || hasFactCategories) && (
          <Card style={styles.totalCard}>
            {hasQuoteCategories && (
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: palette.textPrimary }]}>Quotes per day</Text>
                <View style={styles.totalControls}>
                  <TouchableOpacity
                    style={[
                      styles.totalButton,
                      { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                    ]}
                    onPress={() => setQuotesPerDay((prev) => Math.max(0, prev - 1))}
                  >
                    <Ionicons name="remove" size={20} color={colors.primary} />
                  </TouchableOpacity>
                  <Text style={styles.totalValue}>{quotesPerDay}</Text>
                  <TouchableOpacity
                    style={[
                      styles.totalButton,
                      { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                    ]}
                    onPress={() => setQuotesPerDay((prev) => Math.min(10, prev + 1))}
                  >
                    <Ionicons name="add" size={20} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
            {hasFactCategories && (
              <View style={[styles.totalRow, hasQuoteCategories && { marginTop: spacing.md }]}>
                <Text style={[styles.totalLabel, { color: palette.textPrimary }]}>Facts per day</Text>
                <View style={styles.totalControls}>
                  <TouchableOpacity
                    style={[
                      styles.totalButton,
                      { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                    ]}
                    onPress={() => setFactsPerDay((prev) => Math.max(0, prev - 1))}
                  >
                    <Ionicons name="remove" size={20} color={colors.primary} />
                  </TouchableOpacity>
                  <Text style={styles.totalValue}>{factsPerDay}</Text>
                  <TouchableOpacity
                    style={[
                      styles.totalButton,
                      { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                    ]}
                    onPress={() => setFactsPerDay((prev) => Math.min(10, prev + 1))}
                  >
                    <Ionicons name="add" size={20} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </Card>
        )}

        {/* Next Button */}
        <Button
          title={openedFromSettings ? 'Save changes' : 'Next Step  \u2192'}
          onPress={handleNext}
          variant="primary"
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  personalizationBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.md,
  },
  personalizationText: {
    ...typography.label,
    color: colors.primary,
    fontSize: 11,
  },
  heading: {
    ...typography.headingL,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodyL,
    color: colors.textSecondary,
    marginBottom: spacing['2xl'],
    lineHeight: 24,
  },
  cardsContainer: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  categoryCard: {
    padding: spacing.lg,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  categoryImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: spacing.md,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  categorySubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
  categoryBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryAdjustButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xs,
  },
  categoryBadgeText: {
    ...typography.bodyM,
    fontWeight: '700',
    color: colors.white,
  },
  sliderContainer: {
    marginTop: spacing.xs,
  },
  sliderTrack: {
    height: 6,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.full,
    position: 'relative',
    justifyContent: 'center',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
    position: 'absolute',
    left: 0,
    top: 0,
  },
  sliderThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.primary,
    position: 'absolute',
    top: -7,
    marginLeft: -10,
    ...shadows.card,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  sliderLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  sliderLabelActive: {
    color: colors.primary,
  },
  totalCard: {
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabel: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  totalControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  totalButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalValue: {
    ...typography.headingM,
    color: colors.primary,
    marginHorizontal: spacing.lg,
    minWidth: 30,
    textAlign: 'center',
  },
  note: {
    ...typography.bodyS,
    color: colors.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: spacing['2xl'],
    lineHeight: 18,
    paddingHorizontal: spacing.lg,
  },
});

export default FeedPreferencesScreen;
