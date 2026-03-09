import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, ProgressBar, CircleSelect } from '../../components/common';
import { mockGrowthAreas } from '../../data/mockData';

interface PersonalizeGrowthScreenProps {
  navigation: any;
}

export const PersonalizeGrowthScreen: React.FC<PersonalizeGrowthScreenProps> = ({ navigation }) => {
  const [knowledgeItems, setKnowledgeItems] = useState(
    mockGrowthAreas.knowledgeLearning.map((item) => ({ ...item }))
  );
  const [careerItems, setCareerItems] = useState(
    mockGrowthAreas.careerProductivity.map((item) => ({ ...item }))
  );

  const handleKnowledgeToggle = (id: string) => {
    setKnowledgeItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const handleCareerToggle = (id: string) => {
    setCareerItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
  };

  const handleContinue = () => {
    navigation.navigate('Integrations');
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
          <Text style={styles.onboardingProgressValue}>3 of 4</Text>
        </View>

        <ProgressBar
          step={3}
          totalSteps={4}
          label="Step 3: Personalize Growth"
        />

        <Text style={styles.heading}>Choose your focus areas</Text>
        <Text style={styles.subtitle}>
          Select the topics you'd like to master today.
        </Text>

        {/* Knowledge & Learning Section */}
        <View style={styles.sectionHeaderRow}>
          <Ionicons name="book-outline" size={20} color={colors.primary} />
          <Text style={styles.sectionTitle}>Knowledge & Learning</Text>
        </View>

        <View style={styles.circleGrid}>
          {knowledgeItems.map((item) => (
            <CircleSelect
              key={item.id}
              label={item.name}
              imageUrl={item.image}
              selected={item.selected}
              onPress={() => handleKnowledgeToggle(item.id)}
            />
          ))}
        </View>

        {/* Career & Productivity Section */}
        <View style={styles.sectionHeaderRow}>
          <Ionicons name="briefcase-outline" size={20} color={colors.primary} />
          <Text style={styles.sectionTitle}>Career & Productivity</Text>
        </View>

        <View style={styles.circleGrid}>
          {careerItems.map((item) => (
            <CircleSelect
              key={item.id}
              label={item.name}
              imageUrl={item.image}
              selected={item.selected}
              onPress={() => handleCareerToggle(item.id)}
            />
          ))}
          {/* More categories placeholder */}
          <TouchableOpacity style={styles.moreCategoriesContainer} activeOpacity={0.7}>
            <View style={styles.moreCategoriesCircle}>
              <Ionicons name="add" size={32} color={colors.textMuted} />
            </View>
            <Text style={styles.moreCategoriesLabel}>More categories</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.bottomContainer}>
        <Button
          title="Continue to Dashboard"
          onPress={handleContinue}
          variant="primary"
        />
      </View>

      {/* Bottom Tab Bar (Visual Only) */}
      <View style={styles.tabBar}>
        <View style={styles.tabItem}>
          <Ionicons name="home-outline" size={22} color={colors.tabInactive} />
          <Text style={styles.tabLabel}>Home</Text>
        </View>
        <View style={styles.tabItem}>
          <Ionicons name="book-outline" size={22} color={colors.tabInactive} />
          <Text style={styles.tabLabel}>Learn</Text>
        </View>
        <View style={styles.tabItem}>
          <Ionicons name="briefcase-outline" size={22} color={colors.tabInactive} />
          <Text style={styles.tabLabel}>Career</Text>
        </View>
        <View style={styles.tabItem}>
          <Ionicons name="person-outline" size={22} color={colors.tabInactive} />
          <Text style={styles.tabLabel}>Profile</Text>
        </View>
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
    fontStyle: 'italic',
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodyL,
    color: colors.textSecondary,
    marginBottom: spacing['2xl'],
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
  },
  circleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.xl,
  },
  moreCategoriesContainer: {
    alignItems: 'center',
    width: 90,
    marginRight: spacing.lg,
    opacity: 0.5,
  },
  moreCategoriesCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.backgroundAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  moreCategoriesLabel: {
    ...typography.bodyS,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  bottomContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  // Bottom Tab Bar (Visual Only)
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    ...shadows.bottomTab,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
  },
  tabLabel: {
    ...typography.caption,
    color: colors.tabInactive,
    marginTop: 2,
  },
});

export default PersonalizeGrowthScreen;
