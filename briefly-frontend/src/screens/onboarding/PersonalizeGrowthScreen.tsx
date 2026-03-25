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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, ProgressBar, CircleSelect } from '../../components/common';
import { focusSections } from '../../data/onboardingData';
import { translateUiLabel } from '../../utils/uiLabels';
import {
  getFocusAreaSelections,
  setFocusAreaSelections,
} from '../../services/preferencesService';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type PersonalizeGrowthScreenProps = NativeStackScreenProps<RootStackParamList, 'PersonalizeGrowth'>;

export const PersonalizeGrowthScreen: React.FC<PersonalizeGrowthScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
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
      try {
        const selections = await getFocusAreaSelections();
        if (!mounted) {
          return;
        }
        setSelectedAreaIds(selections.selectedAreaIds);
        setSelectedSubcategoryIds(selections.selectedSubcategoryIds);
        setActiveAreaId(selections.selectedAreaIds[0] ?? null);
      } catch (error) {
        console.warn('Failed to load focus area selections:', error);
      }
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
    try {
      await setFocusAreaSelections({
        selectedAreaIds,
        selectedSubcategoryIds,
      });
      navigation.navigate('Registration');
    } catch (error) {
      console.warn('Failed to save focus area selections:', error);
      Alert.alert(
        t('onboarding.personalize.errorTitle', { defaultValue: 'Error' }),
        t('onboarding.personalize.errorSaving', { defaultValue: 'Failed to save your selections. Please try again.' })
      );
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.headerContainer,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
      >
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
          {t('onboarding.personalize.headerTitle')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.onboardingProgressRow}>
          <Text style={styles.onboardingProgressLabel}>{t('onboarding.market.onboardingProgress')}</Text>
          <Text style={styles.onboardingProgressValue}>{t('onboarding.personalize.progressValue')}</Text>
        </View>

        <ProgressBar
          step={5}
          totalSteps={6}
          label={t('onboarding.personalize.step')}
        />

        <Text style={[styles.heading, { color: palette.textPrimary }]}>
          {t('onboarding.personalize.heading')}
        </Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {t('onboarding.personalize.subtitle')}
        </Text>

        {focusSections.map((section) => (
          <View key={section.id} style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name={section.icon as any} size={20} color={colors.primary} />
              <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
                {translateUiLabel(t, section.title)}
              </Text>
            </View>

            <View style={styles.circleGrid}>
              {section.areas.map((item) => (
                <CircleSelect
                  key={item.id}
                  label={translateUiLabel(t, item.name)}
                  imageUrl={item.image}
                  selected={selectedAreaIds.includes(item.id)}
                  onPress={() => handleAreaToggle(item.id)}
                />
              ))}
            </View>
          </View>
        ))}

        {activeArea && (
          <View
            style={[
              styles.subcategoryPanel,
              { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.subcategoryHeading, { color: palette.textPrimary }]}>
              {t('onboarding.personalize.narrowScope')}: {translateUiLabel(t, activeArea.name)}
            </Text>
            <View style={styles.subcategoryWrap}>
              {activeArea.subcategories.map((subcategory) => {
                const selected = selectedSubcategoryIds.includes(subcategory.id);
                return (
                  <TouchableOpacity
                    key={subcategory.id}
                    style={[
                      styles.subcategoryChip,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.border,
                      },
                      selected && styles.subcategoryChipSelected,
                      selected
                        ? {
                            backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight,
                            borderColor: colors.primary,
                          }
                        : null,
                    ]}
                    onPress={() => handleSubcategoryToggle(subcategory.id)}
                  >
                    <Text
                      style={[
                        styles.subcategoryChipText,
                        { color: palette.textSecondary },
                        selected && styles.subcategoryChipTextSelected,
                      ]}
                    >
                      {translateUiLabel(t, subcategory.name)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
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
          title={t('onboarding.personalize.continueToRegistration')}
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
