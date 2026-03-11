import React, { useMemo, useState } from 'react';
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
import { Button, ProgressBar, CircleSelect } from '../../components/common';
import { mockInterests } from '../../data/mockData';
import { interestRefinements } from '../../data/onboardingData';
import { setFocusAreaSelections } from '../../services/preferencesService';

interface InterestsDiscoveryScreenProps {
  navigation: any;
}

export const InterestsDiscoveryScreen: React.FC<InterestsDiscoveryScreenProps> = ({ navigation }) => {
  const [selectedInterestId, setSelectedInterestId] = useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [selectedLeafIds, setSelectedLeafIds] = useState<string[]>([]);

  const selectedInterest = useMemo(
    () => mockInterests.find((interest) => interest.id === selectedInterestId) ?? null,
    [selectedInterestId]
  );

  const activeRefinement = selectedInterest
    ? interestRefinements[selectedInterest.name]
    : undefined;

  const selectedBranch = activeRefinement?.branches.find((branch) => branch.id === selectedBranchId);

  const handleInterestPress = (id: string) => {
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
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <View style={styles.headerSide}>
          <TouchableOpacity onPress={handleOpenDailyDigest} style={styles.backButton}>
            <Ionicons name="arrow-back" size={20} color={colors.primary} />
            <Text style={styles.backButtonText}>Daily Digest</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.headerTitle}>Interests Discovery</Text>
        <View style={styles.headerSide} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.progressContainer}>
          <ProgressBar
            step={1}
            totalSteps={5}
            label="Step 1: Visual Discovery"
          />
        </View>

        <Text style={styles.heading}>What sparks your curiosity?</Text>
        <Text style={styles.subtitle}>Tap categories to explore deeper topics.</Text>

        <Text style={styles.sectionLabel}>TOP LEVEL INTERESTS</Text>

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

        {selectedInterest && activeRefinement && (
          <View style={styles.refineSection}>
            <View style={styles.refineTitleRow}>
              <Ionicons name="layers-outline" size={20} color={colors.primary} />
              <Text style={styles.refineTitle}>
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
                  <Text style={styles.refineTitle}>{activeRefinement.levelThreeLabel}</Text>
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

      <View style={styles.bottomContainer}>
        <Button
          title="Continue to Integrations >"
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
