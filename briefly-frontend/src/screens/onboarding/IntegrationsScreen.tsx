import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button, ProgressBar } from '../../components/common';
import {
  integrationTabs,
  integrationOptions,
  type IntegrationCategory,
} from '../../data/onboardingData';
import {
  connectIntegration,
  disconnectIntegration,
  getIntegrationConnections,
  type IntegrationProvider,
} from '../../services/integrationService';

interface IntegrationsScreenProps {
  navigation: any;
}

export const IntegrationsScreen: React.FC<IntegrationsScreenProps> = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState<IntegrationCategory>('all');
  const [connectedIds, setConnectedIds] = useState<string[]>([]);
  const [providerState, setProviderState] = useState<
    Partial<Record<IntegrationProvider, { connected: boolean; accountLabel?: string }>>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleIntegrations = useMemo(
    () =>
      integrationOptions.filter((item) =>
        activeTab === 'all' ? true : item.categories.includes(activeTab)
      ),
    [activeTab]
  );

  const loadProviderState = async () => {
    const state = await getIntegrationConnections();
    setProviderState({
      gmail: {
        connected: state.gmail.connected,
        accountLabel: state.gmail.accountLabel,
      },
      outlook: {
        connected: state.outlook.connected,
        accountLabel: state.outlook.accountLabel,
      },
      slack: {
        connected: state.slack.connected,
        accountLabel: state.slack.accountLabel,
      },
      messenger: {
        connected: state.messenger.connected,
        accountLabel: state.messenger.accountLabel,
      },
    });
  };

  useEffect(() => {
    loadProviderState();
  }, []);

  const handleToggleConnect = (id: string) => {
    setConnectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleConnectWithChecks = (id: string, connectionType: 'oauth' | 'api' | 'native') => {
    if (connectionType === 'api' && !process.env.EXPO_PUBLIC_API_BASE_URL) {
      Alert.alert(
        'API Ready',
        'This integration is wired for API mode. Set EXPO_PUBLIC_API_BASE_URL to use your backend.'
      );
    }
    handleToggleConnect(id);
  };

  const handleProviderConnect = async (
    id: string,
    provider: IntegrationProvider,
    currentlyConnected: boolean
  ) => {
    setBusyId(id);
    try {
      if (currentlyConnected) {
        await disconnectIntegration(provider);
      } else {
        await connectIntegration(provider);
      }
      await loadProviderState();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connection failed.';
      Alert.alert('Integration error', message);
    } finally {
      setBusyId(null);
    }
  };

  const handleFinish = () => {
    navigation.navigate('MarketPortfolio');
  };

  const handleSkip = () => {
    navigation.navigate('MarketPortfolio');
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
        <Text style={styles.headerTitle}>Step 2: Connect Integrations</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabRow}
          style={styles.tabScroll}
        >
          {integrationTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.interestTab, active && styles.interestTabActive]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text style={styles.interestEmoji}>{tab.emoji}</Text>
                <Text style={[styles.interestLabel, active && styles.interestLabelActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ProgressBar
          step={2}
          totalSteps={5}
          label="ONBOARDING PROGRESS"
        />

        <Text style={styles.heading}>Connect Your Tools</Text>
        <Text style={styles.subtitle}>
          Use the tabs to configure feeds by category. All integrations are visible in the All tab.
        </Text>

        {visibleIntegrations.map((item) => {
          const providerConnection = item.provider ? providerState[item.provider] : undefined;
          const connected = item.provider
            ? Boolean(providerConnection?.connected)
            : connectedIds.includes(item.id);
          const accountLabel = providerConnection?.accountLabel;
          const isBusy = busyId === item.id;

          return (
            <View key={item.id} style={styles.integrationCard}>
              <View style={[styles.iconCircle, { backgroundColor: item.color + '20' }]}>
                <Text style={styles.iconEmoji}>{item.emoji}</Text>
              </View>
              <View style={styles.integrationInfo}>
                <Text style={styles.integrationTitle}>{item.title}</Text>
                <Text style={styles.integrationDescription}>{item.description}</Text>
                <Text style={styles.integrationMode}>
                  Mode: {item.connectionType.toUpperCase()}
                </Text>
                {connected && accountLabel ? (
                  <Text style={styles.connectedAccount}>Connected as {accountLabel}</Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={[
                  styles.connectButton,
                  connected && styles.connectedButton,
                ]}
                disabled={isBusy}
                onPress={() => {
                  if (item.provider) {
                    handleProviderConnect(item.id, item.provider, connected);
                    return;
                  }
                  handleConnectWithChecks(item.id, item.connectionType);
                }}
                activeOpacity={0.7}
              >
                {isBusy ? (
                  <Text style={styles.connectText}>Working...</Text>
                ) : connected ? (
                  <Text style={styles.connectedText}>Disconnect</Text>
                ) : (
                  <Text style={styles.connectText}>Add to Digest</Text>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.bottomContainer}>
        <Button
          title="Continue to Market Setup >"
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
  tabScroll: {
    marginBottom: spacing.xl,
  },
  tabRow: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  interestTab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 76,
  },
  interestTabActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  interestEmoji: {
    fontSize: 18,
    marginBottom: 2,
  },
  interestLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  interestLabelActive: {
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
  integrationMode: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    letterSpacing: 0.3,
  },
  connectedAccount: {
    ...typography.caption,
    color: colors.primary,
    marginTop: 4,
  },
  connectButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    minWidth: 110,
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
    marginTop: spacing.md,
  },
  skipText: {
    ...typography.bodyM,
    color: colors.textMuted,
  },
});

export default IntegrationsScreen;
