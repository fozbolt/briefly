import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  View,
  Text,
  StyleSheet,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  getQuoteFactPreferences,
  getNewsCategoryPreferences,
  getSocialPulsePreferences,
  setQuoteFactPreferences,
  setNewsCategoryPreferences,
  setSocialPulsePreferences,
  type NewsCategoryPreference,
  type SocialPulsePreferences,
} from '../../services/preferencesService';
import { translateUiLabel } from '../../utils/uiLabels';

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

import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type FeedPreferencesScreenProps = NativeStackScreenProps<RootStackParamList, 'FeedPreferences'>;

export const FeedPreferencesScreen: React.FC<FeedPreferencesScreenProps> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const openedFromSettings = route?.params?.source === 'settings';
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [sliderWidths, setSliderWidths] = useState<Record<string, number>>({});
  const [quotesPerDay, setQuotesPerDay] = useState(1);
  const [factsPerDay, setFactsPerDay] = useState(1);
  const [hasQuoteCategories, setHasQuoteCategories] = useState(false);
  const [hasFactCategories, setHasFactCategories] = useState(false);
  const [socialPulsePreferences, setSocialPulsePreferencesState] = useState<SocialPulsePreferences>({
    twitterCount: 1,
    linkedinCount: 1,
  });

  useEffect(() => {
    let mounted = true;
    const loadPreferences = async () => {
      const [saved, quoteFact, socialCounts] = await Promise.all([
        getNewsCategoryPreferences(),
        getQuoteFactPreferences(),
        getSocialPulsePreferences(),
      ]);
      if (!mounted) {
        return;
      }
      const mapped = saved.map((item) => ({
        id: item.id,
        name: item.name,
        subtitle: item.subtitle,
        icon: item.icon,
        value: item.quantity,
        max: item.max,
        image: item.image,
        sourceSubreddits: item.sourceSubreddits,
      }));
      // Sort: selected categories (quantity > 0) first, then unselected
      mapped.sort((a, b) => {
        const aSelected = a.value > 0 ? 0 : 1;
        const bSelected = b.value > 0 ? 0 : 1;
        return aSelected - bSelected;
      });
      setCategories(mapped);
      setQuotesPerDay(quoteFact.quotesPerDay);
      setFactsPerDay(quoteFact.factsPerDay);
      setHasQuoteCategories(quoteFact.quoteCategories.length > 0);
      setHasFactCategories(quoteFact.factCategories.length > 0);
      setSocialPulsePreferencesState(socialCounts);
    };
    loadPreferences();
    return () => {
      mounted = false;
    };
  }, []);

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

  const persistCategories = async () => {
    try {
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
        setSocialPulsePreferences(socialPulsePreferences),
      ]);
    } catch {
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('settings.saveFailed', {
          defaultValue: 'We could not save your preferences right now. Please try again.',
        })
      );
    }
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
    if (ratio <= 0.3) return t('setup.feedPreferences.rarely');
    if (ratio <= 0.7) return t('setup.feedPreferences.moderate');
    return t('setup.feedPreferences.frequent');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={palette.surface}
      />
      <Header
        title={t('setup.feedPreferences.title')}
        onBack={handleBack}
        rightText={t('common.save')}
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
            label={t('setup.feedPreferences.personalizationProgress')}
          />
        )}

        {/* Labels */}
        <View
          style={[
            styles.personalizationBadge,
            { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
          ]}
        >
          <Text style={styles.personalizationText}>{t('setup.feedPreferences.personalization')}</Text>
        </View>

        {/* Heading */}
        <Text style={[styles.heading, { color: palette.textPrimary }]}>{t('setup.feedPreferences.heading')}</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {t('setup.feedPreferences.subtitle')}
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
                  <Text style={[styles.categoryName, { color: palette.textPrimary }]}>
                    {translateUiLabel(t, category.name)}
                  </Text>
                  <Text style={[styles.categorySubtitle, { color: palette.textSecondary }]}>
                    {translateUiLabel(t, category.subtitle)}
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
                      {t('setup.feedPreferences.rarely')}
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
                      {t('setup.feedPreferences.moderate')}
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
                      {t('setup.feedPreferences.frequent')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          ))}
        </View>

        <Card style={styles.totalCard}>
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: palette.textPrimary }]}>
              {t('settings.socialPulse')}
            </Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: palette.textPrimary }]}>
              {t('widgets.twitter')}
            </Text>
            <View style={styles.totalControls}>
              <TouchableOpacity
                style={[
                  styles.totalButton,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                ]}
                onPress={() =>
                  setSocialPulsePreferencesState((prev) => ({
                    ...prev,
                    twitterCount: Math.max(0, prev.twitterCount - 1),
                  }))
                }
              >
                <Ionicons name="remove" size={20} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.totalValue}>{socialPulsePreferences.twitterCount}</Text>
              <TouchableOpacity
                style={[
                  styles.totalButton,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                ]}
                onPress={() =>
                  setSocialPulsePreferencesState((prev) => ({
                    ...prev,
                    twitterCount: Math.min(5, prev.twitterCount + 1),
                  }))
                }
              >
                <Ionicons name="add" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
          <View style={[styles.totalRow, { marginTop: spacing.md }]}>
            <Text style={[styles.totalLabel, { color: palette.textPrimary }]}>
              {t('widgets.linkedin')}
            </Text>
            <View style={styles.totalControls}>
              <TouchableOpacity
                style={[
                  styles.totalButton,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                ]}
                onPress={() =>
                  setSocialPulsePreferencesState((prev) => ({
                    ...prev,
                    linkedinCount: Math.max(0, prev.linkedinCount - 1),
                  }))
                }
              >
                <Ionicons name="remove" size={20} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.totalValue}>{socialPulsePreferences.linkedinCount}</Text>
              <TouchableOpacity
                style={[
                  styles.totalButton,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                ]}
                onPress={() =>
                  setSocialPulsePreferencesState((prev) => ({
                    ...prev,
                    linkedinCount: Math.min(5, prev.linkedinCount + 1),
                  }))
                }
              >
                <Ionicons name="add" size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {(hasQuoteCategories || hasFactCategories) && (
          <Card style={styles.totalCard}>
            {hasQuoteCategories && (
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: palette.textPrimary }]}>
                  {t('setup.feedPreferences.quotesPerDay', { defaultValue: 'Quotes per day' })}
                </Text>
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
                <Text style={[styles.totalLabel, { color: palette.textPrimary }]}>
                  {t('setup.feedPreferences.factsPerDay', { defaultValue: 'Facts per day' })}
                </Text>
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
          title={
            openedFromSettings
              ? t('common.save')
              : t('setup.feedPreferences.nextStep')
          }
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
