import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, ProgressBar, CircleSelect } from '../../components/common';
import { mockInterests } from '../../data/mockData';
import { interestRefinements } from '../../data/onboardingData';
import {
  getFocusAreaSelections,
  getNewsCategoryPreferences,
  getQuoteFactPreferences,
  setFocusAreaSelections,
  setNewsCategoryPreferences,
  setQuoteFactPreferences,
  type NewsCategoryPreference,
} from '../../services/preferencesService';
import { translateUiLabel } from '../../utils/uiLabels';
import { track } from '../../services/analyticsService';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type InterestsDiscoveryScreenProps = NativeStackScreenProps<RootStackParamList, 'InterestsDiscovery'>;

function mapInterestToCategoryIds(interestName: string): string[] {
  switch (interestName) {
    case 'World News':
    case 'News':
      return ['geopolitics'];
    case 'Stoicism':
      return ['stoicism'];
    case 'Science':
      return ['science'];
    case 'Technology':
    case 'AI & ML':
      return ['technology'];
    case 'Finance':
    case 'Crypto':
      return ['finance'];
    case 'Health':
      return ['health'];
    case 'Philosophy':
      return ['stoicism', 'culture'];
    default:
      return [];
  }
}

const MAX_INTEREST_SELECTIONS = 10;

function mapCategoryIdToInterestNames(categoryId: string): string[] {
  switch (categoryId) {
    case 'geopolitics':
      return ['World News', 'News'];
    case 'science':
      return ['Science'];
    case 'technology':
      return ['Technology'];
    case 'finance':
      return ['Finance'];
    case 'health':
      return ['Health'];
    case 'stoicism':
      return ['Stoicism'];
    default:
      return [];
  }
}

function getInterestBranchIds(interestName: string): string[] {
  return (interestRefinements[interestName]?.branches ?? []).map((branch) => branch.id);
}

function getInterestLeafIds(interestName: string): string[] {
  return (interestRefinements[interestName]?.branches ?? []).flatMap((branch) =>
    branch.leaves.map((leaf) => leaf.id)
  );
}

/** Given a set of branch/leaf IDs, return the parent interest names that own them. */
function getInterestNamesFromSubcategoryIds(branchIds: string[], leafIds: string[]): string[] {
  const names: string[] = [];
  for (const [interestName, config] of Object.entries(interestRefinements)) {
    const ownsBranch = config.branches.some((b) => branchIds.includes(b.id));
    const ownsLeaf = config.branches.some((b) =>
      b.leaves.some((l) => leafIds.includes(l.id))
    );
    if (ownsBranch || ownsLeaf) {
      names.push(interestName);
    }
  }
  return names;
}

export const InterestsDiscoveryScreen: React.FC<InterestsDiscoveryScreenProps> = ({
  navigation,
  route,
}) => {
  const { palette } = useAppPalette();
  const { t } = useTranslation();
  const openedFromSettings = route?.params?.source === 'settings';
  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>([]);
  const [activeInterestId, setActiveInterestId] = useState<string | null>(null);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [selectedLeafIds, setSelectedLeafIds] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    const loadSelections = async () => {
      try {
        const [categories, focusSelections] = await Promise.all([
          getNewsCategoryPreferences(),
          getFocusAreaSelections(),
        ]);
        if (!mounted) {
          return;
        }

        const selectedInterestNames = Array.from(
          new Set([
            ...focusSelections.selectedAreaIds,
            ...categories
              .filter((item) => item.quantity > 0)
              .flatMap((item) => mapCategoryIdToInterestNames(item.id)),
          ])
        );

        const nextInterestIds = mockInterests
          .filter((interest) => selectedInterestNames.includes(interest.name))
          .map((interest) => interest.id);

        const knownBranchIds = new Set(Object.values(interestRefinements).flatMap((config) => config.branches.map((branch) => branch.id)));
        const nextBranchIds = focusSelections.selectedSubcategoryIds.filter((id) => knownBranchIds.has(id));
        const nextLeafIds = focusSelections.selectedSubcategoryIds.filter((id) => !knownBranchIds.has(id));

        setSelectedInterestIds(nextInterestIds);
        setSelectedBranchIds(nextBranchIds);
        setSelectedLeafIds(nextLeafIds);
        setActiveInterestId(nextInterestIds[0] ?? null);
        setActiveBranchId(nextBranchIds[0] ?? null);
      } catch (error) {
        console.warn('Failed to load interest selections:', error);
      }
    };

    void loadSelections();
    return () => {
      mounted = false;
    };
  }, []);

  const selectedCount = selectedInterestIds.length + selectedBranchIds.length + selectedLeafIds.length;

  const selectedInterest = useMemo(
    () => mockInterests.find((interest) => interest.id === activeInterestId) ?? null,
    [activeInterestId]
  );

  const activeRefinement = selectedInterest
    ? interestRefinements[selectedInterest.name]
    : undefined;

  const activeBranch = activeRefinement?.branches.find((branch) =>
    branch.id === activeBranchId
  );

  const showMaxSelectionAlert = () => {
    Alert.alert(
      t('onboarding.interests.maxSelectionsTitle', { defaultValue: 'Dosegnut maksimum' }),
      t('onboarding.interests.maxSelectionsMessage', {
        defaultValue: 'Možete odabrati najviše 10 interesa, podkategorija i fokusa ukupno.',
      })
    );
  };

  const canSelectMore = (alreadySelected: boolean) => {
    if (alreadySelected) {
      return true;
    }
    if (selectedCount >= MAX_INTEREST_SELECTIONS) {
      showMaxSelectionAlert();
      return false;
    }
    return true;
  };

  const handleInterestPress = (id: string) => {
    const interest = mockInterests.find((item) => item.id === id);
    if (!interest) {
      return;
    }

    const alreadySelected = selectedInterestIds.includes(id);
    const isFocused = activeInterestId === id;

    // Tap 1: just focus (show refinements) — no selection change
    if (!isFocused) {
      setActiveInterestId(id);
      setActiveBranchId(null);
      return;
    }

    // Tap 2 (focused + unselected): select it
    if (!alreadySelected) {
      if (!canSelectMore(false)) {
        return;
      }
      setSelectedInterestIds((prev) => [...prev, id]);
      track('category_enabled', { category_id: id, category_name: interest.name });
      return;
    }

    // Tap 3 (focused + selected): deselect it and its children
    const branchIds = getInterestBranchIds(interest.name);
    const leafIds = getInterestLeafIds(interest.name);
    const nextInterestIds = selectedInterestIds.filter((item) => item !== id);
    setSelectedInterestIds(nextInterestIds);
    setSelectedBranchIds((prev) => prev.filter((item) => !branchIds.includes(item)));
    setSelectedLeafIds((prev) => prev.filter((item) => !leafIds.includes(item)));
    setActiveBranchId((prev) => {
      if (!prev || !branchIds.includes(prev)) {
        return prev;
      }
      return null;
    });
    track('category_disabled', { category_id: id, category_name: interest.name });
  };

  const handleBranchPress = (id: string) => {
    if (!activeRefinement) {
      return;
    }
    const branch = activeRefinement.branches.find((item) => item.id === id);
    if (!branch) {
      return;
    }

    const alreadySelected = selectedBranchIds.includes(id);
    const isFocused = activeBranchId === id;

    // Tap 1: just focus (show leaves) — no selection change
    if (!isFocused) {
      setActiveBranchId(id);
      return;
    }

    // Tap 2 (focused + unselected): select it
    if (!alreadySelected) {
      if (!canSelectMore(false)) {
        return;
      }
      setSelectedBranchIds((prev) => [...prev, id]);
      return;
    }

    // Tap 3 (focused + selected): deselect it and its leaves
    setSelectedBranchIds((prev) => prev.filter((item) => item !== id));
    setSelectedLeafIds((prev) =>
      prev.filter((item) => !branch.leaves.some((leaf) => leaf.id === item))
    );
    setActiveBranchId(null);
  };

  const handleLeafPress = (id: string) => {
    const alreadySelected = selectedLeafIds.includes(id);
    if (!canSelectMore(alreadySelected)) {
      return;
    }
    setSelectedLeafIds((prev) => (alreadySelected ? prev.filter((leafId) => leafId !== id) : [...prev, id]));
  };

  const handleContinue = async () => {
    try {
      const selectedInterests = mockInterests.filter((interest) =>
        selectedInterestIds.includes(interest.id)
      );
      const selectedAreaIds = selectedInterests.map((interest) => interest.name);
      const selectedSubcategoryIds = [...selectedBranchIds, ...selectedLeafIds];

      // Derive category IDs from both selected interests AND selected subcategories
      const subcategoryParentNames = getInterestNamesFromSubcategoryIds(selectedBranchIds, selectedLeafIds);
      const allActiveInterestNames = Array.from(
        new Set([...selectedAreaIds, ...subcategoryParentNames])
      );
      const mappedCategoryIds = Array.from(
        new Set(allActiveInterestNames.flatMap((name) => mapInterestToCategoryIds(name)))
      );

      const [currentNewsPreferences, currentQuoteFactPreferences] = await Promise.all([
        getNewsCategoryPreferences(),
        getQuoteFactPreferences(),
      ]);

      const managedCategoryIds = Array.from(
        new Set(mockInterests.flatMap((interest) => mapInterestToCategoryIds(interest.name)))
      );

      const nextNewsPreferences = currentNewsPreferences.map((item) =>
        managedCategoryIds.includes(item.id)
          ? {
              ...item,
              quantity: mappedCategoryIds.includes(item.id) ? Math.max(3, item.quantity) : 0,
            }
          : item
      );

      const nextQuoteCategories = new Set(currentQuoteFactPreferences.quoteCategories);
      const nextFactCategories = new Set(currentQuoteFactPreferences.factCategories);

      if (allActiveInterestNames.includes('Stoicism') || allActiveInterestNames.includes('Philosophy')) {
        nextQuoteCategories.add('Stoicism');
      }
      if (allActiveInterestNames.includes('Science')) {
        nextFactCategories.add('Science');
      }

      await Promise.all([
        setFocusAreaSelections({ selectedAreaIds, selectedSubcategoryIds }),
        setNewsCategoryPreferences(nextNewsPreferences),
        setQuoteFactPreferences({
          ...currentQuoteFactPreferences,
          quoteCategories: Array.from(nextQuoteCategories),
          factCategories: Array.from(nextFactCategories),
        }),
      ]);

      if (openedFromSettings) {
        navigation.goBack();
        return;
      }
      navigation.navigate('QuotesFactsSetup');
    } catch (error) {
      console.warn('Failed to save interest selections:', error);
      Alert.alert(
        t('onboarding.interests.errorTitle', { defaultValue: 'Error' }),
        t('onboarding.interests.errorSaving', { defaultValue: 'Failed to save your interest selections. Please try again.' })
      );
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.headerContainer,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
      >
        <View style={styles.headerSide}>
          {openedFromSettings ? (
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={20} color={palette.textPrimary} />
            </TouchableOpacity>
          ) : null}
        </View>
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
          {openedFromSettings ? t('settings.categoriesTopics') : t('onboarding.interests.title')}
        </Text>
        <View style={styles.headerSide} />
      </View>

      {/* Banner strip — sign-in link for returning users (onboarding only) */}
      {!openedFromSettings && (
        <TouchableOpacity
          style={[
            styles.bannerStrip,
            { backgroundColor: palette.surfaceAlt, borderBottomColor: palette.border },
          ]}
          onPress={() => navigation.navigate('Login')}
          activeOpacity={0.7}
        >
          <Text style={[styles.bannerText, { color: palette.textSecondary }]}>
            {t('auth.login.alreadyHaveAccount')}{' '}
          </Text>
          <Text style={[styles.bannerLink, { color: colors.primary }]}>
            {t('auth.login.signIn')}
          </Text>
        </TouchableOpacity>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!openedFromSettings && (
          <View style={styles.progressContainer}>
            <ProgressBar
              step={1}
              totalSteps={6}
              label={t('onboarding.interests.step')}
            />
          </View>
        )}

        <Text style={[styles.heading, { color: palette.textPrimary }]}>
          {t('onboarding.interests.heading')}
        </Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {openedFromSettings
            ? t('onboarding.interests.settingsSubtitle')
            : t('onboarding.interests.subtitle')}
        </Text>

        <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>
          {openedFromSettings
            ? t('onboarding.interests.digestCategories')
            : t('onboarding.interests.topLevelInterests')}
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.circleRow}
          style={styles.circleScroll}
        >
          {mockInterests.map((interest) => (
            <CircleSelect
              key={interest.id}
              label={translateUiLabel(t, interest.name)}
              imageUrl={interest.image}
              selected={selectedInterestIds.includes(interest.id)}
              onPress={() => handleInterestPress(interest.id)}
            />
          ))}
        </ScrollView>

        <Text style={[styles.selectionCounter, { color: palette.textMuted }]}>
          {t('onboarding.interests.selectionCount', {
            defaultValue: '{{count}} / 10 odabrano',
            count: selectedCount,
          })}
        </Text>

        {selectedInterest && activeRefinement && (
          <View style={styles.refineSection}>
            <View style={styles.refineTitleRow}>
              <Ionicons name="layers-outline" size={20} color={colors.primary} />
              <Text style={[styles.refineTitle, { color: palette.textPrimary }]}>
                {t('onboarding.interests.refine', {
                  interest: translateUiLabel(t, selectedInterest.name),
                  label: translateUiLabel(t, activeRefinement.levelTwoLabel),
                })}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.circleRow}
              style={styles.circleScroll}
            >
              {activeRefinement.branches.map((branch) => (
                <CircleSelect
                  key={branch.id}
                  label={translateUiLabel(t, branch.name)}
                  imageUrl={branch.image}
                  selected={selectedBranchIds.includes(branch.id)}
                  onPress={() => handleBranchPress(branch.id)}
                />
              ))}
            </ScrollView>

            {activeBranch && (
              <View style={styles.localFocusSection}>
                <View style={styles.refineTitleRow}>
                  <Ionicons name="funnel-outline" size={20} color={colors.primary} />
                  <Text style={[styles.refineTitle, { color: palette.textPrimary }]}>
                    {activeRefinement.levelThreeLabel}
                  </Text>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.circleRow}
                  style={styles.circleScroll}
                >
                  {activeBranch.leaves.map((leaf) => (
                    <CircleSelect
                      key={leaf.id}
                      label={translateUiLabel(t, leaf.name)}
                      imageUrl={leaf.image}
                      selected={selectedLeafIds.includes(leaf.id)}
                      onPress={() => handleLeafPress(leaf.id)}
                    />
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.bottomContainer,
          { backgroundColor: palette.surface, borderTopColor: palette.divider },
        ]}
      >
        <Button
          title={
            openedFromSettings
              ? t('onboarding.interests.saveCategories')
              : t('onboarding.interests.continueToFactsQuotes')
          }
          onPress={handleContinue}
          variant="primary"
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
      justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  headerSide: {
    minWidth: 120,
    minHeight: 24,
  },
  backButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xs,
    marginLeft: -spacing.xs,
  },
  backButtonText: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.xs,
    textDecorationLine: 'underline',
  },
  headerTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  progressContainer: {
    marginTop: spacing.sm,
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
  },
  sectionLabel: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  circleScroll: {
    marginBottom: spacing.xl,
  },
  circleRow: {
    paddingRight: spacing.lg,
    alignItems: 'flex-start',
  },
  selectionCounter: {
    ...typography.bodyS,
    marginBottom: spacing.lg,
  },
  refineSection: {
    marginTop: spacing.sm,
  },
  refineTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  refineTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
  },
  localFocusSection: {
    marginTop: spacing.md,
  },
  bannerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: '#EEF2FF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0D8F0',
  },
  bannerText: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
  bannerLink: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  bottomContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

export default InterestsDiscoveryScreen;
