import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../../theme';
import { Button, ProgressBar } from '../../components/common';
import {
  getQuoteFactPreferences,
  setQuoteFactPreferences,
} from '../../services/preferencesService';

interface QuotesFactsSetupScreenProps {
  navigation: any;
}

const QUOTE_CATEGORIES = ['Stoicism', 'Motivation', 'Leadership', 'Productivity', 'Philosophy', 'Mindset'];
const FACT_CATEGORIES = ['Science', 'Space', 'History', 'Nature', 'Technology', 'Health'];

function toggleItem(list: string[], item: string): string[] {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

export const QuotesFactsSetupScreen: React.FC<QuotesFactsSetupScreenProps> = ({ navigation }) => {
  const [quoteCategories, setQuoteCategories] = useState<string[]>([]);
  const [factCategories, setFactCategories] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const current = await getQuoteFactPreferences();
      if (!mounted) return;
      setQuoteCategories(current.quoteCategories);
      setFactCategories(current.factCategories);
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const handleContinue = async () => {
    await setQuoteFactPreferences({
      quoteCategories,
      factCategories,
      quotesPerDay: 1,
      factsPerDay: 1,
    });
    navigation.navigate('Integrations');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Step 2: Facts & Quotes</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ProgressBar step={2} totalSteps={6} label="Step 2: Facts & Quotes" />
        <Text style={styles.heading}>Choose optional quote and fact topics</Text>
        <Text style={styles.subtitle}>
          Select what you want to see in Daily Digest. Quantity is configured later in Feed Preferences.
        </Text>

        <Text style={styles.sectionTitle}>Quotes</Text>
        <View style={styles.chipWrap}>
          {QUOTE_CATEGORIES.map((item) => {
            const selected = quoteCategories.includes(item);
            return (
              <TouchableOpacity
                key={item}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => setQuoteCategories((prev) => toggleItem(prev, item))}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{item}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Facts</Text>
        <View style={styles.chipWrap}>
          {FACT_CATEGORIES.map((item) => {
            const selected = factCategories.includes(item);
            return (
              <TouchableOpacity
                key={item}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => setFactCategories((prev) => toggleItem(prev, item))}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{item}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.bottom}>
        <Button title="Continue to Integrations >" onPress={handleContinue} variant="primary" />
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

