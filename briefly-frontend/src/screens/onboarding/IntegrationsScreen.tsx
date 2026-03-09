import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, ProgressBar } from '../../components/common';

interface IntegrationsScreenProps {
  navigation: any;
}

interface IntegrationItem {
  id: string;
  title: string;
  description: string;
  emoji: string;
  color: string;
  connected: boolean;
}

const INTEREST_CIRCLES = [
  { id: '1', label: 'World\nNews', emoji: '🌍' },
  { id: '2', label: 'Finance', emoji: '💰' },
  { id: '3', label: 'Tech', emoji: '💻' },
  { id: '4', label: 'Lit', emoji: '📚' },
];

const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'calendar',
    title: 'Calendar Digest',
    description: 'Summarize your upcoming schedule into a daily view.',
    emoji: '📅',
    color: '#4CAF50',
    connected: false,
  },
  {
    id: 'todo',
    title: 'Todo List Digest',
    description: 'Priority view of your daily tasks and goals.',
    emoji: '✅',
    color: '#FF9800',
    connected: false,
  },
  {
    id: 'reminders',
    title: 'Reminders Digest',
    description: 'Never miss a critical nudge or upcoming deadline.',
    emoji: '✉️',
    color: '#9C27B0',
    connected: false,
  },
  {
    id: 'outlook',
    title: 'Outlook',
    description: 'Sync your enterprise mail and keep track of your meetings.',
    emoji: '📧',
    color: '#2196F3',
    connected: false,
  },
  {
    id: 'slack',
    title: 'Slack',
    description: 'Get highlights from channels you\'ve been mentioned in.',
    emoji: '💬',
    color: '#E91E63',
    connected: false,
  },
];

export const IntegrationsScreen: React.FC<IntegrationsScreenProps> = ({ navigation }) => {
  const [integrations, setIntegrations] = useState<IntegrationItem[]>(INITIAL_INTEGRATIONS);

  const handleToggleConnect = (id: string) => {
    setIntegrations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, connected: !item.connected } : item
      )
    );
  };

  const handleFinish = () => {
    navigation.navigate('Registration');
  };

  const handleSkip = () => {
    navigation.navigate('Registration');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Step 4: Connect Integrations</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Interest circles row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.interestRow}
          style={styles.interestScroll}
        >
          {INTEREST_CIRCLES.map((item) => (
            <View key={item.id} style={styles.interestItem}>
              <View style={styles.interestCircle}>
                <Text style={styles.interestEmoji}>{item.emoji}</Text>
              </View>
              <Text style={styles.interestLabel} numberOfLines={2}>
                {item.label}
              </Text>
            </View>
          ))}
        </ScrollView>

        {/* Progress */}
        <ProgressBar
          step={4}
          totalSteps={4}
          label="ONBOARDING PROGRESS"
        />

        {/* Heading */}
        <Text style={styles.heading}>Connect Your Tools</Text>
        <Text style={styles.subtitle}>
          Get personalized summaries from your favorite apps.
        </Text>

        {/* Integration Cards */}
        {integrations.map((item) => (
          <View key={item.id} style={styles.integrationCard}>
            <View style={[styles.iconCircle, { backgroundColor: item.color + '20' }]}>
              <Text style={styles.iconEmoji}>{item.emoji}</Text>
            </View>
            <View style={styles.integrationInfo}>
              <Text style={styles.integrationTitle}>{item.title}</Text>
              <Text style={styles.integrationDescription}>{item.description}</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.connectButton,
                item.connected && styles.connectedButton,
              ]}
              onPress={() => handleToggleConnect(item.id)}
              activeOpacity={0.7}
            >
              {item.connected ? (
                <Text style={styles.connectedText}>{'✓ Connected'}</Text>
              ) : (
                <Text style={styles.connectText}>Add to Digest</Text>
              )}
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      {/* Bottom Actions */}
      <View style={styles.bottomContainer}>
        <Button
          title="Finish Setup"
          onPress={handleFinish}
          variant="primary"
        />
        <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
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
    paddingTop: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  interestScroll: {
    marginBottom: spacing.xl,
  },
  interestRow: {
    paddingRight: spacing.lg,
    gap: spacing.lg,
  },
  interestItem: {
    alignItems: 'center',
    width: 56,
  },
  interestCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  interestEmoji: {
    fontSize: 18,
  },
  interestLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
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
  integrationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  iconEmoji: {
    fontSize: 22,
  },
  integrationInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  integrationTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  integrationDescription: {
    ...typography.bodyS,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  connectButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    minWidth: 100,
    alignItems: 'center',
  },
  connectedButton: {
    backgroundColor: colors.primaryLight,
  },
  connectText: {
    ...typography.buttonS,
    color: colors.white,
    fontSize: 12,
  },
  connectedText: {
    ...typography.buttonS,
    color: colors.primary,
    fontSize: 12,
  },
  bottomContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    alignItems: 'center',
  },
  skipButton: {
    paddingVertical: spacing.md,
  },
  skipText: {
    ...typography.bodyM,
    color: colors.textSecondary,
    fontWeight: '500',
  },
});

export default IntegrationsScreen;
