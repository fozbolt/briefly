import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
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
  getProviderSetupStatus,
  type IntegrationProvider,
  type ProviderSetupStatus,
} from '../../services/integrationService';
import {
  getProviderCredentials,
  setProviderCredentials,
  type ProviderCredentials,
} from '../../services/integrationCredentialsService';
import {
  connectPhoneIntegration,
  disconnectPhoneIntegration,
  getPhoneIntegrationConnections,
  type PhoneIntegrationConnection,
  type PhoneIntegrationId,
} from '../../services/phoneIntegrationService';

interface IntegrationsScreenProps {
  navigation: any;
}

interface SetupModalState {
  visible: boolean;
  provider: IntegrationProvider | null;
  integrationId: string | null;
}

interface SetupField {
  key: keyof ProviderCredentials;
  label: string;
  placeholder: string;
  secure?: boolean;
}

const SETUP_FIELDS: Record<IntegrationProvider, SetupField[]> = {
  gmail: [
    {
      key: 'googleClientId',
      label: 'Google OAuth Client ID',
      placeholder: 'Google OAuth client id',
    },
  ],
  outlook: [
    {
      key: 'microsoftClientId',
      label: 'Microsoft OAuth Client ID',
      placeholder: 'Microsoft app client id',
    },
    {
      key: 'microsoftTenantId',
      label: 'Tenant ID (optional)',
      placeholder: 'common',
    },
  ],
  slack: [
    {
      key: 'slackUserToken',
      label: 'Slack User Token (optional shortcut)',
      placeholder: 'xoxp-...',
      secure: true,
    },
    {
      key: 'slackClientId',
      label: 'Slack Client ID',
      placeholder: 'Slack app client id',
    },
    {
      key: 'slackClientSecret',
      label: 'Slack Client Secret',
      placeholder: 'Slack app client secret',
      secure: true,
    },
    {
      key: 'slackScopes',
      label: 'Scopes (optional)',
      placeholder: 'channels:read,groups:read,im:read,...',
    },
  ],
  messenger: [
    {
      key: 'messengerPageToken',
      label: 'Facebook Page Token (optional shortcut)',
      placeholder: 'EAAB...',
      secure: true,
    },
    {
      key: 'messengerPageId',
      label: 'Facebook Page ID (optional shortcut)',
      placeholder: 'Facebook page id',
    },
    {
      key: 'messengerPageName',
      label: 'Page Name (optional)',
      placeholder: 'Support Inbox',
    },
    {
      key: 'facebookAppId',
      label: 'Facebook App ID',
      placeholder: 'Facebook app id',
    },
    {
      key: 'facebookAppSecret',
      label: 'Facebook App Secret',
      placeholder: 'Facebook app secret',
      secure: true,
    },
    {
      key: 'facebookScopes',
      label: 'Scopes (optional)',
      placeholder: 'pages_show_list,pages_read_engagement,pages_messaging',
    },
  ],
};

function isPhoneIntegrationId(id: string): id is PhoneIntegrationId {
  return id === 'phone-schedule' || id === 'phone-todos';
}

export const IntegrationsScreen: React.FC<IntegrationsScreenProps> = ({ navigation }) => {
  const { isDark, palette } = useAppPalette();
  const [activeTab, setActiveTab] = useState<IntegrationCategory>('all');
  const [connectedIds, setConnectedIds] = useState<string[]>([]);
  const [providerState, setProviderState] = useState<
    Partial<Record<IntegrationProvider, { connected: boolean; accountLabel?: string }>>
  >({});
  const [phoneState, setPhoneState] = useState<
    Partial<Record<PhoneIntegrationId, PhoneIntegrationConnection>>
  >({});
  const [setupStatus, setSetupStatus] = useState<Partial<Record<IntegrationProvider, ProviderSetupStatus>>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const [setupModal, setSetupModal] = useState<SetupModalState>({
    visible: false,
    provider: null,
    integrationId: null,
  });
  const [setupForm, setSetupForm] = useState<ProviderCredentials>({});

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

  const loadSetupStatus = async () => {
    const providers: IntegrationProvider[] = ['gmail', 'outlook', 'slack', 'messenger'];
    const statuses = await Promise.all(providers.map((provider) => getProviderSetupStatus(provider)));
    setSetupStatus(
      statuses.reduce((acc, item) => {
        acc[item.provider] = item;
        return acc;
      }, {} as Partial<Record<IntegrationProvider, ProviderSetupStatus>>)
    );
  };

  const loadPhoneState = async () => {
    const state = await getPhoneIntegrationConnections();
    setPhoneState(state);
  };

  useEffect(() => {
    loadProviderState();
    loadSetupStatus();
    loadPhoneState();
  }, []);

  const openSetupModal = async (provider: IntegrationProvider, integrationId: string) => {
    const credentials = await getProviderCredentials(provider);
    setSetupForm(credentials);
    setSetupModal({
      visible: true,
      provider,
      integrationId,
    });
  };

  const closeSetupModal = () => {
    setSetupModal({
      visible: false,
      provider: null,
      integrationId: null,
    });
    setSetupForm({});
  };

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

  const handlePhoneConnect = async (
    id: PhoneIntegrationId,
    currentlyConnected: boolean
  ) => {
    setBusyId(id);
    try {
      if (currentlyConnected) {
        await disconnectPhoneIntegration(id);
      } else {
        await connectPhoneIntegration(id);
      }
      await loadPhoneState();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Permission request failed.';
      Alert.alert('Phone permission', message);
    } finally {
      setBusyId(null);
    }
  };

  const connectProviderFlow = async (
    id: string,
    provider: IntegrationProvider,
    currentlyConnected: boolean
  ) => {
    if (!currentlyConnected) {
      Alert.alert(
        'Provider Authorization',
        'You will be redirected to the provider sign-in popup. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Continue',
            onPress: async () => {
              try {
                setBusyId(id);
                await connectIntegration(provider);
                await Promise.all([loadProviderState(), loadSetupStatus()]);
              } catch (error) {
                const message = error instanceof Error ? error.message : 'Connection failed.';
                Alert.alert('Integration error', message);
              } finally {
                setBusyId(null);
              }
            },
          },
        ]
      );
      return;
    }

    setBusyId(id);
    try {
      await disconnectIntegration(provider);
      await Promise.all([loadProviderState(), loadSetupStatus()]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connection failed.';
      Alert.alert('Integration error', message);
    } finally {
      setBusyId(null);
    }
  };

  const handleProviderConnect = async (
    id: string,
    provider: IntegrationProvider,
    currentlyConnected: boolean
  ) => {
    const status = await getProviderSetupStatus(provider);
    if (!currentlyConnected && !status.ready) {
      await openSetupModal(provider, id);
      return;
    }
    await connectProviderFlow(id, provider, currentlyConnected);
  };

  const handleSaveSetup = async (connectAfterSave: boolean) => {
    const provider = setupModal.provider;
    if (!provider) {
      return;
    }

    await setProviderCredentials(provider, setupForm);
    const status = await getProviderSetupStatus(provider);
    setSetupStatus((prev) => ({
      ...prev,
      [provider]: status,
    }));

    if (!status.ready) {
      Alert.alert('Missing setup fields', status.missing.join('\n'));
      return;
    }

    closeSetupModal();

    if (connectAfterSave && setupModal.integrationId) {
      await connectProviderFlow(setupModal.integrationId, provider, false);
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
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>Step 3: Connect Integrations</Text>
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
                style={[
                  styles.interestTab,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.border,
                  },
                  active && styles.interestTabActive,
                  active
                    ? {
                        backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight,
                        borderColor: colors.primary,
                      }
                    : null,
                ]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text style={styles.interestEmoji}>{tab.emoji}</Text>
                <Text
                  style={[
                    styles.interestLabel,
                    { color: palette.textSecondary },
                    active && styles.interestLabelActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ProgressBar
          step={3}
          totalSteps={6}
          label="ONBOARDING PROGRESS"
        />

        <Text style={[styles.heading, { color: palette.textPrimary }]}>Connect Your Tools</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Configure OAuth/API keys or grant phone permissions, then authorize each provider. Gmail and Outlook open a browser consent popup. For the most reliable OAuth redirects, use a development build instead of Expo Go.
        </Text>

        {visibleIntegrations.map((item) => {
          const isPhoneItem = item.connectionType === 'native' && isPhoneIntegrationId(item.id);
          const phoneIntegrationId = isPhoneItem ? (item.id as PhoneIntegrationId) : null;
          const phoneConnection = phoneIntegrationId ? phoneState[phoneIntegrationId] : undefined;
          const providerConnection = item.provider ? providerState[item.provider] : undefined;
          const providerSetup = item.provider ? setupStatus[item.provider] : undefined;
          const connected = item.provider
            ? Boolean(providerConnection?.connected)
            : isPhoneItem
            ? Boolean(phoneConnection?.connected)
            : connectedIds.includes(item.id);
          const accountLabel = providerConnection?.accountLabel;
          const isBusy = busyId === item.id;

          return (
            <View
              key={item.id}
              style={[styles.integrationCard, { backgroundColor: palette.surface }]}
            >
              <View style={[styles.iconCircle, { backgroundColor: item.color + '20' }]}>
                <Text style={styles.iconEmoji}>{item.emoji}</Text>
              </View>
              <View style={styles.integrationInfo}>
                <Text style={[styles.integrationTitle, { color: palette.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.integrationDescription, { color: palette.textSecondary }]}>{item.description}</Text>
                <Text style={[styles.integrationMode, { color: palette.textMuted }]}>
                  Mode: {item.connectionType.toUpperCase()}
                </Text>
                {item.provider && providerSetup && (
                  <Text style={[styles.setupStatusText, providerSetup.ready ? styles.setupReady : styles.setupMissing]}>
                    {providerSetup.ready
                      ? `Setup ready (${providerSetup.mode.toUpperCase()})`
                      : `Setup required: ${providerSetup.missing.join(', ')}`}
                  </Text>
                )}
                {isPhoneItem && phoneConnection && (
                  <Text
                    style={[
                      styles.setupStatusText,
                      phoneConnection.permission === 'granted' ? styles.setupReady : styles.setupMissing,
                    ]}
                  >
                    {phoneConnection.permission === 'granted'
                      ? 'Permission granted'
                      : phoneConnection.permission === 'denied'
                      ? 'Permission denied'
                      : 'Permission not requested'}
                  </Text>
                )}
                {connected && accountLabel ? (
                  <Text style={styles.connectedAccount}>Connected as {accountLabel}</Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={[
                  styles.connectButton,
                  connected && styles.connectedButton,
                  !connected
                    ? { backgroundColor: colors.primary }
                    : {
                        backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight,
                      },
                ]}
                disabled={isBusy}
                onPress={() => {
                  if (item.provider) {
                    handleProviderConnect(item.id, item.provider, connected);
                    return;
                  }
                  if (phoneIntegrationId) {
                    handlePhoneConnect(phoneIntegrationId, connected);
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
                  <Text style={styles.connectText}>Authorize</Text>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.bottomContainer,
          { backgroundColor: palette.surface, borderTopColor: palette.divider },
        ]}
      >
        <Button
          title="Continue to Market Setup >"
          onPress={handleFinish}
          variant="primary"
        />
        <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={setupModal.visible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: palette.surface }]}>
            <View style={[styles.modalHeader, { borderBottomColor: palette.divider }]}>
              <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
                {setupModal.provider ? `Setup ${setupModal.provider}` : 'Provider Setup'}
              </Text>
              <TouchableOpacity onPress={closeSetupModal}>
                <Ionicons name="close" size={22} color={palette.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalSubtitle, { color: palette.textSecondary }]}>
              Enter OAuth/API credentials. This is required before the provider consent popup opens.
            </Text>

            <ScrollView style={styles.modalFields} showsVerticalScrollIndicator={false}>
              {setupModal.provider &&
                SETUP_FIELDS[setupModal.provider].map((field) => (
                  <View key={field.key} style={styles.fieldGroup}>
                    <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>{field.label}</Text>
                    <TextInput
                      style={[
                        styles.fieldInput,
                        {
                          color: palette.textPrimary,
                          backgroundColor: palette.surfaceAlt,
                          borderColor: palette.border,
                        },
                      ]}
                      placeholder={field.placeholder}
                      placeholderTextColor={palette.textMuted}
                      secureTextEntry={Boolean(field.secure)}
                      value={(setupForm[field.key] as string | undefined) ?? ''}
                      onChangeText={(value) =>
                        setSetupForm((prev) => ({
                          ...prev,
                          [field.key]: value,
                        }))
                      }
                    />
                  </View>
                ))}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[
                  styles.modalSecondary,
                  { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
                ]}
                onPress={() => handleSaveSetup(false)}
              >
                <Text style={[styles.modalSecondaryText, { color: palette.textPrimary }]}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimary} onPress={() => handleSaveSetup(true)}>
                <Text style={styles.modalPrimaryText}>Save & Authorize</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  setupStatusText: {
    ...typography.caption,
    marginTop: 4,
  },
  setupReady: {
    color: colors.success,
  },
  setupMissing: {
    color: colors.warning,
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
    minWidth: 106,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '85%',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
    textTransform: 'capitalize',
  },
  modalSubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  modalFields: {
    flex: 1,
  },
  fieldGroup: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    ...typography.bodyS,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  fieldInput: {
    ...typography.bodyM,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  modalSecondary: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  modalSecondaryText: {
    ...typography.bodyM,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  modalPrimary: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  modalPrimaryText: {
    ...typography.bodyM,
    color: colors.white,
    fontWeight: '600',
  },
});

export default IntegrationsScreen;
