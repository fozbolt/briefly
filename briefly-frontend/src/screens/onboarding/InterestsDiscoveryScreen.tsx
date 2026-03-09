import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Modal,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, ProgressBar, CircleSelect } from '../../components/common';
import { mockInterests, mockRegions, mockLocalFocus } from '../../data/mockData';

interface InterestsDiscoveryScreenProps {
  navigation: any;
}

export const InterestsDiscoveryScreen: React.FC<InterestsDiscoveryScreenProps> = ({ navigation }) => {
  const [interests, setInterests] = useState(
    mockInterests.map((item) => ({ ...item, selected: false }))
  );
  const [selectedInterestId, setSelectedInterestId] = useState<string | null>(null);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [selectedLocalFocusIds, setSelectedLocalFocusIds] = useState<string[]>([]);
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);

  const selectedInterest = interests.find((i) => i.id === selectedInterestId);

  const handleInterestPress = (id: string) => {
    setInterests((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      )
    );
    setSelectedInterestId(id);
    setSelectedRegionId(null);
    setSelectedLocalFocusIds([]);
  };

  const handleRegionPress = (id: string) => {
    setSelectedRegionId(id === selectedRegionId ? null : id);
    setSelectedLocalFocusIds([]);
  };

  const handleLocalFocusPress = (id: string) => {
    setSelectedLocalFocusIds((prev) =>
      prev.includes(id) ? prev.filter((fid) => fid !== id) : [...prev, id]
    );
  };

  const handleContinue = () => {
    navigation.navigate('MarketPortfolio');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleSignIn = () => {
    setShowWelcomeBack(false);
    navigation.navigate('Login');
  };

  const handleContinueAsGuest = () => {
    setShowWelcomeBack(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Interests Discovery (Visual)</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.progressContainer}>
          <ProgressBar
            step={1}
            totalSteps={3}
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
          {interests.map((interest) => (
            <CircleSelect
              key={interest.id}
              label={interest.name}
              imageUrl={interest.image}
              selected={interest.selected}
              onPress={() => handleInterestPress(interest.id)}
            />
          ))}
        </ScrollView>

        {selectedInterest && selectedInterest.selected && (
          <View style={styles.refineSection}>
            <View style={styles.refineTitleRow}>
              <Ionicons name="globe-outline" size={20} color={colors.primary} />
              <Text style={styles.refineTitle}>
                Refine {selectedInterest.name}: Regional
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.circleRow}
              style={styles.circleScroll}
            >
              {mockRegions.map((region) => (
                <CircleSelect
                  key={region.id}
                  label={region.name}
                  imageUrl={region.image}
                  selected={selectedRegionId === region.id}
                  onPress={() => handleRegionPress(region.id)}
                />
              ))}
            </ScrollView>

            {selectedRegionId && (
              <View style={styles.localFocusSection}>
                <View style={styles.refineTitleRow}>
                  <Ionicons name="location-outline" size={20} color={colors.primary} />
                  <Text style={styles.refineTitle}>Specific Local Focus</Text>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.circleRow}
                  style={styles.circleScroll}
                >
                  {mockLocalFocus.map((city) => (
                    <CircleSelect
                      key={city.id}
                      label={city.name}
                      imageUrl={city.image}
                      selected={selectedLocalFocusIds.includes(city.id)}
                      onPress={() => handleLocalFocusPress(city.id)}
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
          title="Continue to Utility Setup >"
          onPress={handleContinue}
          variant="primary"
        />
      </View>

      {/* Welcome Back Modal */}
      <Modal
        visible={showWelcomeBack}
        transparent
        animationType="fade"
        onRequestClose={() => setShowWelcomeBack(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <Ionicons name="person-circle-outline" size={64} color={colors.primary} />
            </View>
            <Text style={styles.modalTitle}>Welcome back</Text>
            <Text style={styles.modalSubtitle}>
              Pick up right where you left off by signing in.
            </Text>
            <Button
              title="Sign in to your account"
              onPress={handleSignIn}
              variant="primary"
              style={styles.modalButton}
            />
            <TouchableOpacity onPress={handleContinueAsGuest} style={styles.guestLink}>
              <Text style={styles.guestLinkText}>Continue as guest</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    marginBottom: spacing.lg,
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
    marginBottom: spacing.lg,
  },
  refineTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
  },
  localFocusSection: {
    marginTop: spacing.sm,
  },
  bottomContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  // Welcome Back Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing['3xl'],
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing['3xl'],
    alignItems: 'center',
    width: '100%',
    ...shadows.elevated,
  },
  modalIconContainer: {
    marginBottom: spacing.xl,
  },
  modalTitle: {
    ...typography.headingL,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  modalSubtitle: {
    ...typography.bodyL,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing['2xl'],
  },
  modalButton: {
    marginBottom: spacing.lg,
  },
  guestLink: {
    paddingVertical: spacing.sm,
  },
  guestLinkText: {
    ...typography.bodyM,
    color: colors.textSecondary,
    fontWeight: '500',
  },
});

export default InterestsDiscoveryScreen;
