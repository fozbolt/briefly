import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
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
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type IntegrationsScreenProps = NativeStackScreenProps<RootStackParamList, 'Integrations'>;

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
  linkedin: [
    {
      key: 'linkedinClientId',
      label: 'LinkedIn Client ID',
      placeholder: 'LinkedIn app client id',
    },
  ],
};

const SETUP_HELP_URLS: Partial<Record<IntegrationProvider, { label: string; url: string }>> = {
  gmail: {
    label: 'Open Google Cloud Console',
    url: 'https://console.cloud.google.com/apis/credentials',
  },
  outlook: {
    label: 'Open Microsoft App Registrations',
    url: 'https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade',
  },
  slack: {
    label: 'Open Slack App Settings',
    url: 'https://api.slack.com/apps',
  },
  messenger: {
    label: 'Open Meta App Dashboard',
    url: 'https://developers.facebook.com/apps/',
  },
};

function isPhoneIntegrationId(id: string): id is PhoneIntegrationId {
  return id === 'phone-schedule' || id === 'phone-todos';
}

function nonEmpty(value?: string): boolean {
  return Boolean(value?.trim());
}

function titleCaseProvider(provider: IntegrationProvider): string {
  switch (provider) {
    case 'gmail':
      return 'Gmail';
    case 'outlook':
      return 'Outlook';
    case 'slack':
      return 'Slack';
    case 'messenger':
      return 'Messenger';
    default:
      return provider;
  }
}

function requiresAppOwnerOauthSetup(provider: IntegrationProvider): boolean {
  return provider === 'gmail' || provider === 'outlook';
}

function getProviderDraftStatus(
  provider: IntegrationProvider,
  credentials: ProviderCredentials
): { ready: boolean; missing: string[] } {
  if (provider === 'gmail') {
    const clientId =
      credentials.googleClientId ?? process.env.EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID ?? '';
    const missing = nonEmpty(clientId) ? [] : ['Google OAuth Client ID'];
    return { ready: missing.length === 0, missing };
  }

  if (provider === 'outlook') {
    const clientId =
      credentials.microsoftClientId ?? process.env.EXPO_PUBLIC_MICROSOFT_OAUTH_CLIENT_ID ?? '';
    const missing = nonEmpty(clientId) ? [] : ['Microsoft OAuth Client ID'];
    return { ready: missing.length === 0, missing };
  }

  if (provider === 'slack') {
    const token = credentials.slackUserToken ?? process.env.EXPO_PUBLIC_SLACK_USER_TOKEN ?? '';
    if (nonEmpty(token)) {
      return { ready: true, missing: [] };
    }
    const clientId = credentials.slackClientId ?? process.env.EXPO_PUBLIC_SLACK_CLIENT_ID ?? '';
    const clientSecret =
      credentials.slackClientSecret ?? process.env.EXPO_PUBLIC_SLACK_CLIENT_SECRET ?? '';
    const missing = [
      nonEmpty(clientId) ? null : 'Slack Client ID',
      nonEmpty(clientSecret) ? null : 'Slack Client Secret',
    ].filter((item): item is string => Boolean(item));
    return { ready: missing.length === 0, missing };
  }

  const pageToken =
    credentials.messengerPageToken ?? process.env.EXPO_PUBLIC_MESSENGER_PAGE_TOKEN ?? '';
  const pageId = credentials.messengerPageId ?? process.env.EXPO_PUBLIC_MESSENGER_PAGE_ID ?? '';
  if (nonEmpty(pageToken) && nonEmpty(pageId)) {
    return { ready: true, missing: [] };
  }

  const appId = credentials.facebookAppId ?? process.env.EXPO_PUBLIC_FACEBOOK_APP_ID ?? '';
  const appSecret =
    credentials.facebookAppSecret ?? process.env.EXPO_PUBLIC_FACEBOOK_APP_SECRET ?? '';
  const missing = [
    nonEmpty(appId) ? null : 'Facebook App ID',
    nonEmpty(appSecret) ? null : 'Facebook App Secret',
  ].filter((item): item is string => Boolean(item));
  return { ready: missing.length === 0, missing };
}

export const IntegrationsScreen: React.FC<IntegrationsScreenProps> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const openedFromSettings = route?.params?.source === 'settings';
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
  const [setupError, setSetupError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const visibleIntegrations = useMemo(
    () =>
      integrationOptions.filter((item) =>
        activeTab === 'all' ? true : item.categories.includes(activeTab)
      ),
    [activeTab]
  );

  const loadProviderState = async () => {
    try {
      const state = await getIntegrationConnections();
      if (!mountedRef.current) return;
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
    } catch (error) {
      console.warn('Failed to load provider state:', error);
    }
  };

  const loadSetupStatus = async () => {
    try {
      const providers: IntegrationProvider[] = ['gmail', 'outlook', 'slack', 'messenger'];
      const statuses = await Promise.all(providers.map((provider) => getProviderSetupStatus(provider)));
      if (!mountedRef.current) return;
      setSetupStatus(
        statuses.reduce((acc, item) => {
          acc[item.provider] = item;
          return acc;
        }, {} as Partial<Record<IntegrationProvider, ProviderSetupStatus>>)
      );
    } catch (error) {
      console.warn('Failed to load setup status:', error);
    }
  };

  const loadPhoneState = async () => {
    try {
      const state = await getPhoneIntegrationConnections();
      if (!mountedRef.current) return;
      setPhoneState(state);
    } catch (error) {
      console.warn('Failed to load phone state:', error);
    }
  };

  useEffect(() => {
    loadProviderState();
    loadSetupStatus();
    loadPhoneState();
  }, []);

  const openSetupModal = async (provider: IntegrationProvider, integrationId: string) => {
    const credentials = await getProviderCredentials(provider);
    if (!mountedRef.current) return;
    setSetupForm(credentials);
    setSetupError(null);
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
    setSetupError(null);
  };

  const handleToggleConnect = (id: string) => {
    setConnectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleConnectWithChecks = (id: string, connectionType: 'oauth' | 'api' | 'native') => {
    if (connectionType === 'api' && !process.env.EXPO_PUBLIC_API_BASE_URL) {
      Alert.alert(
        t('onboarding.integrations.apiReady'),
        t('onboarding.integrations.apiReadyMessage')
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
      Alert.alert(t('onboarding.integrations.permissionTitle'), message);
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
      try {
        setBusyId(id);
        await connectIntegration(provider);
        if (!mountedRef.current) return;
        await Promise.all([loadProviderState(), loadSetupStatus()]);
      } catch (error) {
        if (!mountedRef.current) return;
        const message = error instanceof Error ? error.message : 'Connection failed.';
        Alert.alert(t('onboarding.integrations.integrationError'), message);
      } finally {
        if (mountedRef.current) setBusyId(null);
      }
      return;
    }

    setBusyId(id);
    try {
      await disconnectIntegration(provider);
      if (!mountedRef.current) return;
      await Promise.all([loadProviderState(), loadSetupStatus()]);
    } catch (error) {
      if (!mountedRef.current) return;
      const message = error instanceof Error ? error.message : 'Connection failed.';
      Alert.alert(t('onboarding.integrations.integrationError'), message);
    } finally {
      if (mountedRef.current) setBusyId(null);
    }
  };

  const handleProviderConnect = async (
    id: string,
    provider: IntegrationProvider,
    currentlyConnected: boolean
  ) => {
    try {
      const status = await getProviderSetupStatus(provider);
      if (!mountedRef.current) return;
      if (!currentlyConnected && !status.ready) {
        if (requiresAppOwnerOauthSetup(provider)) {
          Alert.alert(
            t('onboarding.integrations.providerSetupUnavailableTitle'),
            t('onboarding.integrations.providerSetupUnavailableMessage', {
              provider: titleCaseProvider(provider),
            })
          );
          return;
        }
        await openSetupModal(provider, id);
        return;
      }
      await connectProviderFlow(id, provider, currentlyConnected);
    } catch (error) {
      if (!mountedRef.current) return;
      console.warn('Failed to check provider setup status:', error);
      Alert.alert(
        t('onboarding.integrations.integrationError'),
        error instanceof Error ? error.message : 'Failed to check provider setup status.'
      );
    }
  };

  const handleSaveSetup = async () => {
    const provider = setupModal.provider;
    if (!provider) {
      return;
    }

    const draftStatus = getProviderDraftStatus(provider, setupForm);
    if (!draftStatus.ready) {
      setSetupError(`Required: ${draftStatus.missing.join(', ')}`);
      return;
    }

    try {
      await setProviderCredentials(provider, setupForm);
      const status = await getProviderSetupStatus(provider);
      if (!mountedRef.current) return;
      setSetupStatus((prev) => ({
        ...prev,
        [provider]: status,
      }));

      if (!status.ready) {
        setSetupError(`Required: ${status.missing.join(', ')}`);
        return;
      }

      const integrationId = setupModal.integrationId;
      closeSetupModal();

      if (integrationId) {
        await connectProviderFlow(integrationId, provider, false);
      }
    } catch (error) {
      if (!mountedRef.current) return;
      console.warn('Failed to save provider setup:', error);
      Alert.alert(
        t('onboarding.integrations.integrationError'),
        error instanceof Error ? error.message : 'Failed to save provider setup.'
      );
    }
  };

  const handleFinish = () => {
    if (openedFromSettings) {
      navigation.goBack();
      return;
    }
    navigation.navigate('MarketPortfolio');
  };

  const handleSkip = () => {
    if (openedFromSettings) {
      navigation.goBack();
      return;
    }
    navigation.navigate('MarketPortfolio');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const modalProvider = setupModal.provider;
  const modalFields = modalProvider ? SETUP_FIELDS[modalProvider] : [];
  const modalHelp = modalProvider ? SETUP_HELP_URLS[modalProvider] : undefined;
  const draftStatus = modalProvider
    ? getProviderDraftStatus(modalProvider, setupForm)
    : { ready: false, missing: [] as string[] };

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
          {openedFromSettings
            ? t('settings.connectedAccounts')
            : t('onboarding.integrations.step')}
        </Text>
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

        {!openedFromSettings ? (
          <ProgressBar
            step={3}
            totalSteps={6}
            label={t('onboarding.integrations.onboardingProgress')}
          />
        ) : null}

        <Text style={[styles.heading, { color: palette.textPrimary }]}>
          {t('onboarding.integrations.heading')}
        </Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {t('onboarding.integrations.subtitle')}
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
                  {t('onboarding.integrations.mode')}: {item.connectionType.toUpperCase()}
                </Text>
                {item.provider && providerSetup && (
                  <Text style={[styles.setupStatusText, providerSetup.ready ? styles.setupReady : styles.setupMissing]}>
                    {providerSetup.ready
                      ? `${t('onboarding.integrations.setupReady')} (${providerSetup.mode.toUpperCase()})`
                      : requiresAppOwnerOauthSetup(item.provider)
                        ? t('onboarding.integrations.providerConfiguredByApp')
                        : `${t('onboarding.integrations.setupRequired')}: ${providerSetup.missing.join(', ')}`}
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
                      ? t('onboarding.integrations.permissionGranted')
                      : phoneConnection.permission === 'denied'
                      ? t('onboarding.integrations.permissionDenied')
                      : t('onboarding.integrations.permissionNotRequested')}
                  </Text>
                )}
                {connected && accountLabel ? (
                  <Text style={styles.connectedAccount}>
                    {t('onboarding.integrations.connectedAs')} {accountLabel}
                  </Text>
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
                  <Text style={styles.connectText}>{t('onboarding.integrations.working')}</Text>
                ) : connected ? (
                  <Text style={styles.connectedText}>{t('onboarding.integrations.disconnect')}</Text>
                ) : item.provider && providerSetup && !providerSetup.ready ? (
                  <Text style={styles.connectText}>
                    {requiresAppOwnerOauthSetup(item.provider)
                      ? t('onboarding.integrations.appSetupNeeded')
                      : t('onboarding.integrations.enterOauthId')}
                  </Text>
                ) : (
                  <Text style={styles.connectText}>{t('onboarding.integrations.authorize')}</Text>
                )}
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>

      {!openedFromSettings ? (
        <View
          style={[
            styles.bottomContainer,
            { backgroundColor: palette.surface, borderTopColor: palette.divider },
          ]}
        >
          <Button
            title={t('onboarding.integrations.continueToMarket')}
            onPress={handleFinish}
            variant="primary"
          />
          <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
            <Text style={styles.skipText}>{t('onboarding.integrations.skipForNow')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <Modal visible={setupModal.visible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <KeyboardAvoidingView
            style={styles.modalKeyboardWrap}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={16}
          >
            <View style={[styles.modalCard, { backgroundColor: palette.surface }]}>
              <View style={[styles.modalHeader, { borderBottomColor: palette.divider }]}>
                <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
                  {modalProvider
                    ? t('onboarding.integrations.providerSetupFor', {
                        provider: titleCaseProvider(modalProvider),
                      })
                    : t('onboarding.integrations.providerSetup')}
                </Text>
                <TouchableOpacity onPress={closeSetupModal}>
                  <Ionicons name="close" size={22} color={palette.textPrimary} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalSubtitle, { color: palette.textSecondary }]}>
                {modalProvider
                  ? t('onboarding.integrations.setupIntroProvider', {
                      provider: titleCaseProvider(modalProvider),
                    })
                  : t('onboarding.integrations.setupInstructions')}
              </Text>

              {modalHelp ? (
                <TouchableOpacity
                  style={[
                    styles.helpLinkButton,
                    {
                      backgroundColor: isDark ? 'rgba(59,130,246,0.14)' : colors.primaryLight,
                      borderColor: colors.primary,
                    },
                  ]}
                  onPress={() => {
                    Linking.openURL(modalHelp.url).catch(() => {
                      Alert.alert(t('onboarding.integrations.unableToOpenLink'), modalHelp.url);
                    });
                  }}
                >
                  <Ionicons name="open-outline" size={16} color={colors.primary} />
                  <Text style={styles.helpLinkText}>
                    {t('onboarding.integrations.openProviderPortal', { provider: titleCaseProvider(modalProvider!) })}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {setupError ? (
                <View
                  style={[
                    styles.inlineErrorBox,
                    {
                      backgroundColor: isDark ? 'rgba(239,68,68,0.16)' : '#FEF2F2',
                      borderColor: isDark ? 'rgba(248,113,113,0.42)' : '#FECACA',
                    },
                  ]}
                >
                  <Text style={styles.inlineErrorText}>{setupError}</Text>
                </View>
              ) : null}

              <ScrollView
                style={styles.modalFields}
                contentContainerStyle={styles.modalFieldsContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {modalFields.map((field) => (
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
                      autoCapitalize="none"
                      autoCorrect={false}
                      value={(setupForm[field.key] as string | undefined) ?? ''}
                      onChangeText={(value) => {
                        setSetupError(null);
                        setSetupForm((prev) => ({
                          ...prev,
                          [field.key]: value,
                        }));
                      }}
                    />
                  </View>
                ))}

                {!draftStatus.ready ? (
                  <Text style={[styles.helperText, { color: palette.textMuted }]}>
                    {t('onboarding.integrations.missingPrefix')} {draftStatus.missing.join(', ')}
                  </Text>
                ) : (
                  <Text style={[styles.helperText, { color: colors.success }]}>
                    {t('onboarding.integrations.readyNextOauth')}
                  </Text>
                )}
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[
                    styles.modalSecondary,
                    { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
                  ]}
                  onPress={closeSetupModal}
                >
                  <Text style={[styles.modalSecondaryText, { color: palette.textPrimary }]}>
                    {t('onboarding.integrations.cancel')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalPrimary,
                    !draftStatus.ready && styles.modalPrimaryDisabled,
                  ]}
                  onPress={handleSaveSetup}
                  disabled={!draftStatus.ready}
                >
                  <Text style={styles.modalPrimaryText}>{t('onboarding.integrations.continueToOauth')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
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
  modalKeyboardWrap: {
    flex: 1,
    justifyContent: 'flex-end',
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
  helpLinkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  helpLinkText: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  modalFields: {
    maxHeight: 320,
  },
  modalFieldsContent: {
    paddingBottom: spacing.sm,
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
  helperText: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  inlineErrorBox: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  inlineErrorText: {
    ...typography.bodyS,
    color: colors.error,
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
  modalPrimaryDisabled: {
    opacity: 0.45,
  },
  modalPrimaryText: {
    ...typography.bodyM,
    color: colors.white,
    fontWeight: '600',
  },
});

export default IntegrationsScreen;
