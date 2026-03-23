import React, { useEffect, useState } from 'react';
import { Alert, View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, ProgressBar } from '../../components/common';
import {
  getQuoteFactPreferences,
  setQuoteFactPreferences,
} from '../../services/preferencesService';
import { translateUiLabel } from '../../utils/uiLabels';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type QuotesFactsSetupScreenProps = NativeStackScreenProps<RootStackParamList, 'QuotesFactsSetup'>;

const QUOTE_CATEGORIES = ['Stoicism', 'Motivation', 'Leadership', 'Productivity', 'Philosophy', 'Mindset'];
const FACT_CATEGORIES = ['Science', 'Space', 'History', 'Nature', 'Technology', 'Health'];

function toggleItem(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

export const QuotesFactsSetupScreen: React.FC<QuotesFactsSetupScreenProps> = ({ navigation }) => {
  const { isDark, palette } = useAppPalette();
  const { t } = useTranslation();
  const [quoteCategories, setQuoteCategories] = useState<string[]>([]);
  const [factCategories, setFactCategories] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const current = await getQuoteFactPreferences();
        if (!mounted) return;
        setQuoteCategories(current.quoteCategories);
        setFactCategories(current.factCategories);
      } catch (error) {
        console.warn('Failed to load quote/fact preferences:', error);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const handleContinue = async () => {
    try {
      await setQuoteFactPreferences({
        quoteCategories,
        factCategories,
        quotesPerDay: 1,
        factsPerDay: 1,
      });
      navigation.navigate('Integrations');
    } catch (error) {
      console.warn('Failed to save quote/fact preferences:', error);
      Alert.alert(
        t('onboarding.quotesFacts.errorTitle', { defaultValue: 'Error' }),
        t('onboarding.quotesFacts.errorSaving', { defaultValue: 'Failed to save your preferences. Please try again.' })
      );
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
      >
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
          {t('onboarding.quotesFacts.headerTitle')}
        </Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ProgressBar step={2} totalSteps={6} label={t('onboarding.quotesFacts.step')} />
        <Text style={[styles.heading, { color: palette.textPrimary }]}>
          {t('onboarding.quotesFacts.heading')}
        </Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {t('onboarding.quotesFacts.subtitle')}
        </Text>

        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          {t('onboarding.quotesFacts.quotes')}
        </Text>
        <View style={styles.chipWrap}>
          {QUOTE_CATEGORIES.map((item) => {
            const selected = quoteCategories.includes(item);
            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.chip,
                  {
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                  },
                  selected && styles.chipSelected,
                  selected
                    ? {
                        backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight,
                        borderColor: colors.primary,
                      }
                    : null,
                ]}
                onPress={() => setQuoteCategories((prev) => toggleItem(prev, item))}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: palette.textSecondary },
                    selected && styles.chipTextSelected,
                  ]}
                >
                  {translateUiLabel(t, item)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          {t('onboarding.quotesFacts.facts')}
        </Text>
        <View style={styles.chipWrap}>
          {FACT_CATEGORIES.map((item) => {
            const selected = factCategories.includes(item);
            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.chip,
                  {
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                  },
                  selected && styles.chipSelected,
                  selected
                    ? {
                        backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight,
                        borderColor: colors.primary,
                      }
                    : null,
                ]}
                onPress={() => setFactCategories((prev) => toggleItem(prev, item))}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: palette.textSecondary },
                    selected && styles.chipTextSelected,
                  ]}
                >
                  {translateUiLabel(t, item)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottom,
          { backgroundColor: palette.surface, borderTopColor: palette.divider },
        ]}
      >
        <Button title={t('onboarding.quotesFacts.continue')} onPress={handleContinue} variant="primary" />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backButton: { width: 44, alignItems: 'center' },
  headerTitle: { ...typography.headingS, color: colors.textPrimary },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing['3xl'] },
  heading: { ...typography.headingL, color: colors.textPrimary, marginTop: spacing.md, marginBottom: spacing.sm },
  subtitle: { ...typography.bodyM, color: colors.textSecondary, marginBottom: spacing.xl },
  sectionTitle: { ...typography.headingS, color: colors.textPrimary, marginBottom: spacing.sm, marginTop: spacing.md },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: colors.backgroundAlt,
  },
  chipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  chipText: { ...typography.bodyS, color: colors.textSecondary, fontWeight: '600' },
  chipTextSelected: { color: colors.primary },
  bottom: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.white,
  },
});

export default QuotesFactsSetupScreen;
