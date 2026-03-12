import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, ProgressBar, CircleSelect } from '../../components/common';
import { mockInterests } from '../../data/mockData';
import { interestRefinements } from '../../data/onboardingData';
import {
  getNewsCategoryPreferences,
  setFocusAreaSelections,
  setNewsCategoryPreferences,
  type NewsCategoryPreference,
} from '../../services/preferencesService';

interface InterestsDiscoveryScreenProps {
  navigation: any;
  route?: {
    params?: {
      source?: 'settings' | 'onboarding';
    };
  };
}

export const InterestsDiscoveryScreen: React.FC<InterestsDiscoveryScreenProps> = ({
  navigation,
  route,
}) => {
  const { palette } = useAppPalette();
  const openedFromSettings = route?.params?.source === 'settings';
  const [selectedInterestId, setSelectedInterestId] = useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [selectedLeafIds, setSelectedLeafIds] = useState<string[]>([]);
  const [settingsCategories, setSettingsCategories] = useState<NewsCategoryPreference[]>([]);
  const [selectedSettingsCategoryIds, setSelectedSettingsCategoryIds] = useState<string[]>([]);

  useEffect(() => {
    if (!openedFromSettings) {
      return;
    }

    let mounted = true;
    const loadCategories = async () => {
      const categories = await getNewsCategoryPreferences();
      if (!mounted) {
        return;
      }
      setSettingsCategories(categories);
      setSelectedSettingsCategoryIds(
        categories.filter((item) => item.quantity > 0).map((item) => item.id)
      );
    };

    void loadCategories();
    return () => {
      mounted = false;
    };
  }, [openedFromSettings]);

  const selectedInterest = useMemo(
    () => mockInterests.find((interest) => interest.id === selectedInterestId) ?? null,
    [selectedInterestId]
  );

  const activeRefinement = selectedInterest
    ? interestRefinements[selectedInterest.name]
    : undefined;

  const selectedBranch = activeRefinement?.branches.find((branch) => branch.id === selectedBranchId);

  const handleInterestPress = (id: string) => {
    if (openedFromSettings) {
      setSelectedSettingsCategoryIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
      return;
    }
    setSelectedLeafIds([]);
    setSelectedBranchId(null);
    setSelectedInterestId((prev) => (prev === id ? null : id));
  };

  const handleBranchPress = (id: string) => {
    setSelectedLeafIds([]);
    setSelectedBranchId((prev) => (prev === id ? null : id));
  };

  const handleLeafPress = (id: string) => {
    setSelectedLeafIds((prev) =>
      prev.includes(id) ? prev.filter((leafId) => leafId !== id) : [...prev, id]
    );
  };

  const handleContinue = async () => {
    if (openedFromSettings) {
      await setNewsCategoryPreferences(
        settingsCategories.map((item) => ({
          ...item,
          quantity: selectedSettingsCategoryIds.includes(item.id)
            ? Math.max(1, item.quantity)
            : 0,
        }))
      );
      navigation.goBack();
      return;
    }

    const selectedAreaIds: string[] = selectedInterest ? [selectedInterest.name] : [];
    const selectedSubcategoryIds: string[] = [
      ...(selectedBranchId ? [selectedBranchId] : []),
      ...selectedLeafIds,
    ];
    await setFocusAreaSelections({ selectedAreaIds, selectedSubcategoryIds });
    navigation.navigate('QuotesFactsSetup');
  };

  const handleOpenDailyDigest = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });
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
          ) : (
            <TouchableOpacity onPress={handleOpenDailyDigest} style={styles.backButton}>
              <Ionicons name="arrow-back" size={20} color={colors.primary} />
              <Text style={styles.backButtonText}>Daily Digest</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
          {openedFromSettings ? 'Categories & Topics' : 'Interests Discovery'}
        </Text>
        <View style={styles.headerSide} />
      </View>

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
              label="Step 1: Visual Discovery"
            />
          </View>
        )}

        <Text style={[styles.heading, { color: palette.textPrimary }]}>What sparks your curiosity?</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {openedFromSettings
            ? 'Choose which digest categories stay active. Feed Density controls how many items each category shows.'
            : 'Tap categories to explore deeper topics.'}
        </Text>

        <Text style={[styles.sectionLabel, { color: palette.textSecondary }]}>
          {openedFromSettings ? 'DIGEST CATEGORIES' : 'TOP LEVEL INTERESTS'}
        </Text>

        {openedFromSettings ? (
          <View style={styles.settingsCategoryGrid}>
            {settingsCategories.map((category) => (
              <CircleSelect
                key={category.id}
                label={category.name}
                imageUrl={category.image}
                selected={selectedSettingsCategoryIds.includes(category.id)}
                onPress={() => handleInterestPress(category.id)}
              />
            ))}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.circleRow}
            style={styles.circleScroll}
          >
            {mockInterests.map((interest) => (
              <CircleSelect
                key={interest.id}
                label={interest.name}
                imageUrl={interest.image}
                selected={selectedInterestId === interest.id}
                onPress={() => handleInterestPress(interest.id)}
              />
            ))}
          </ScrollView>
        )}

        {!openedFromSettings && selectedInterest && activeRefinement && (
          <View style={styles.refineSection}>
            <View style={styles.refineTitleRow}>
              <Ionicons name="layers-outline" size={20} color={colors.primary} />
              <Text style={[styles.refineTitle, { color: palette.textPrimary }]}>
                Refine {selectedInterest.name}: {activeRefinement.levelTwoLabel}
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
                  label={branch.name}
                  imageUrl={branch.image}
                  selected={selectedBranchId === branch.id}
                  onPress={() => handleBranchPress(branch.id)}
                />
              ))}
            </ScrollView>

            {selectedBranch && (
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
                  {selectedBranch.leaves.map((leaf) => (
                    <CircleSelect
                      key={leaf.id}
                      label={leaf.name}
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
          title={openedFromSettings ? 'Save categories' : 'Continue to Facts & Quotes >'}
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
  },
  settingsCategoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.xl,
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
  bottomContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

export default InterestsDiscoveryScreen;
