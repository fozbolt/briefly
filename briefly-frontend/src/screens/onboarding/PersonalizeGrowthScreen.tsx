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
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Button, ProgressBar, CircleSelect } from '../../components/common';
import { focusSections } from '../../data/onboardingData';
import {
  getFocusAreaSelections,
  setFocusAreaSelections,
} from '../../services/preferencesService';

interface PersonalizeGrowthScreenProps {
  navigation: any;
}

export const PersonalizeGrowthScreen: React.FC<PersonalizeGrowthScreenProps> = ({ navigation }) => {
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[]>([]);
  const [selectedSubcategoryIds, setSelectedSubcategoryIds] = useState<string[]>([]);
  const [activeAreaId, setActiveAreaId] = useState<string | null>(null);

  const allAreas = useMemo(
    () => focusSections.flatMap((section) => section.areas),
    []
  );

  const activeArea = allAreas.find((area) => area.id === activeAreaId) ?? null;

  useEffect(() => {
    let mounted = true;
    const loadSelections = async () => {
      const selections = await getFocusAreaSelections();
      if (!mounted) {
        return;
      }
      setSelectedAreaIds(selections.selectedAreaIds);
      setSelectedSubcategoryIds(selections.selectedSubcategoryIds);
      setActiveAreaId(selections.selectedAreaIds[0] ?? null);
    };
    loadSelections();
    return () => {
      mounted = false;
    };
  }, []);

  const handleAreaToggle = (id: string) => {
    setSelectedAreaIds((prev) =>
      prev.includes(id) ? prev.filter((areaId) => areaId !== id) : [...prev, id]
    );
    setActiveAreaId(id);
  };

  const handleSubcategoryToggle = (id: string) => {
    setSelectedSubcategoryIds((prev) =>
      prev.includes(id) ? prev.filter((subId) => subId !== id) : [...prev, id]
    );
  };

  const handleContinue = async () => {
    await setFocusAreaSelections({
      selectedAreaIds,
      selectedSubcategoryIds,
    });
    navigation.navigate('Registration');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Personalize Your Growth</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.onboardingProgressRow}>
          <Text style={styles.onboardingProgressLabel}>Onboarding Progress</Text>
          <Text style={styles.onboardingProgressValue}>4 of 5</Text>
        </View>

        <ProgressBar
          step={4}
          totalSteps={5}
          label="Step 4: Personalize Growth"
        />

        <Text style={styles.heading}>Choose your focus areas</Text>
        <Text style={styles.subtitle}>
          Pick categories first, then narrow down with subcategories for better personalization.
        </Text>

        {focusSections.map((section) => (
          <View key={section.id} style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name={section.icon as any} size={20} color={colors.primary} />
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>

            <View style={styles.circleGrid}>
              {section.areas.map((item) => (
                <CircleSelect
                  key={item.id}
                  label={item.name}
                  imageUrl={item.image}
                  selected={selectedAreaIds.includes(item.id)}
                  onPress={() => handleAreaToggle(item.id)}
                />
              ))}
            </View>
          </View>
        ))}

        {activeArea && (
          <View style={styles.subcategoryPanel}>
            <Text style={styles.subcategoryHeading}>
              Narrow scope: {activeArea.name}
            </Text>
            <View style={styles.subcategoryWrap}>
              {activeArea.subcategories.map((subcategory) => {
                const selected = selectedSubcategoryIds.includes(subcategory.id);
                return (
                  <TouchableOpacity
                    key={subcategory.id}
                    style={[
                      styles.subcategoryChip,
                      selected && styles.subcategoryChipSelected,
                    ]}
                    onPress={() => handleSubcategoryToggle(subcategory.id)}
                  >
                    <Text
                      style={[
                        styles.subcategoryChipText,
                        selected && styles.subcategoryChipTextSelected,
                      ]}
                    >
                      {subcategory.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomContainer}>
        <Button
          title="Continue to Registration >"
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
  backButton: {
    padding: spacing.xs,
    width: 44,
  },
  headerTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  onboardingProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  onboardingProgressLabel: {
    ...typography.bodyS,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  onboardingProgressValue: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '600',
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
  sectionBlock: {
    marginBottom: spacing.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
  },
  circleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  subcategoryPanel: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  subcategoryHeading: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  subcategoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  subcategoryChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: colors.white,
  },
  subcategoryChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  subcategoryChipText: {
    ...typography.bodyS,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  subcategoryChipTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  bottomContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
});

export default PersonalizeGrowthScreen;
