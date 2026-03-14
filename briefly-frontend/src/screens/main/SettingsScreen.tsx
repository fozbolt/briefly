import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { CommonActions } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { borderRadius, colors, shadows, spacing, typography } from '../../theme';
import { applyLanguagePreference, APP_LANGUAGE_OPTIONS, LANGUAGE_LABELS } from '../../i18n';
import type { AppLanguage } from '../../i18n';
import {
  deleteCurrentAccount,
  getPreferredDisplayName,
  getCurrentUserProfile,
  logout,
  updateCurrentUserProfile,
} from '../../services/authService';
import {
  clearCommuteRoute,
  getAppTheme,
  getCommuteRoute,
  getDigestSchedule,
  getFocusAreaSelections,
  getLanguage,
  getNewsCategoryPreferences,
  getQuoteFactPreferences,
  getSocialPulsePreferences,
  getTemperatureUnit,
  getWidgetLayoutPreferences,
  getWidgetOrderPreferences,
  setAppTheme,
  setCommuteRoute,
  setTemperatureUnit,
  setWidgetLayoutPreferences,
  setWidgetOrderPreferences,
  type AppTheme,
  type CommuteRoute,
  type TemperatureUnit,
  type WidgetLayoutPreferences,
  type WidgetPreferenceKey,
} from '../../services/preferencesService';
import { sendPriceAlertTestNotification } from '../../services/notificationService';
import { getSavedItems } from '../../services/savedItemsService';
import { getDigestHistory } from '../../services/digestHistoryService';
import { buildInsightsSnapshot } from '../../services/insightsMetricsService';

interface SettingsScreenProps {
  navigation: any;
  route?: {
    params?: {
      openCommuteRoute?: boolean;
    };
  };
}

type SettingsAction =
  | 'profile'
  | 'email'
  | 'accounts'
  | 'categories'
  | 'feed-density'
  | 'temperature-unit'
  | 'commute-route'
  | 'notification-schedule'
  | 'widget-layout'
  | 'data-export'
  | 'delete-account'
  | 'privacy'
  | 'terms'
  | 'theme'
  | 'language'
  | 'about'
  | 'version'
  | 'test-notification';

type SettingsIcon = keyof typeof Ionicons.glyphMap;

interface SettingsRow {
  action: SettingsAction;
  icon: SettingsIcon;
  label: string;
  value?: string;
  hasChevron?: boolean;
  isDestructive?: boolean;
}

interface SettingsSection {
  title: string;
  rows: SettingsRow[];
}

const DEFAULT_WIDGET_ORDER: WidgetPreferenceKey[] = [
  'dailyPulse',
  'morningBriefing',
  'threeThings',
  'personalizedNews',
  'quoteOfDay',
  'dailyFact',
  'upcomingTasks',
  'emailDigest',
  'unreadMessages',
  'socialPulse',
  'financeOverview',
  'knowledgeLearning',
  'careerProductivity',
  'recommendations',
];

const DEFAULT_WIDGET_LAYOUT: WidgetLayoutPreferences = {
  morningBriefing: true,
  dailyPulse: true,
  threeThings: true,
  personalizedNews: true,
  emailDigest: true,
  upcomingTasks: true,
  unreadMessages: true,
  socialPulse: true,
  financeOverview: true,
  knowledgeLearning: true,
  careerProductivity: true,
  recommendations: true,
  quoteOfDay: true,
  dailyFact: true,
};

const WIDGET_METADATA: Record<
  WidgetPreferenceKey,
  { labelKey: string; icon: SettingsIcon }
> = {
  morningBriefing: { labelKey: 'settings.morningBriefing', icon: 'sunny-outline' },
  dailyPulse: { labelKey: 'settings.dailyPulse', icon: 'pulse-outline' },
  threeThings: { labelKey: 'settings.newsSignals', icon: 'newspaper-outline' },
  personalizedNews: { labelKey: 'settings.personalizedNews', icon: 'globe-outline' },
  emailDigest: { labelKey: 'settings.emailDigest', icon: 'mail-outline' },
  upcomingTasks: { labelKey: 'settings.upcomingTasks', icon: 'calendar-outline' },
  unreadMessages: { labelKey: 'settings.unreadMessages', icon: 'chatbubbles-outline' },
  socialPulse: { labelKey: 'settings.socialPulse', icon: 'logo-twitter' },
  financeOverview: { labelKey: 'settings.financeOverview', icon: 'cash-outline' },
  knowledgeLearning: { labelKey: 'settings.knowledgeLearning', icon: 'book-outline' },
  careerProductivity: { labelKey: 'settings.careerProductivity', icon: 'briefcase-outline' },
  recommendations: { labelKey: 'settings.recommendations', icon: 'sparkles-outline' },
  quoteOfDay: { labelKey: 'settings.quoteOfDay', icon: 'chatbubble-outline' },
  dailyFact: { labelKey: 'settings.dailyFact', icon: 'bulb-outline' },
};

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation, route }) => {
  const { t, i18n } = useTranslation();
  const systemScheme = useColorScheme();
  const [theme, setThemeState] = useState<AppTheme>('system');
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [temperatureUnit, setTemperatureUnitState] = useState<TemperatureUnit>('C');
  const [commuteRoute, setCommuteRouteState] = useState<CommuteRoute | null>(null);
  const [widgetLayout, setWidgetLayoutState] =
    useState<WidgetLayoutPreferences>(DEFAULT_WIDGET_LAYOUT);
  const [widgetOrder, setWidgetOrderState] =
    useState<WidgetPreferenceKey[]>(DEFAULT_WIDGET_ORDER);
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [widgetModalVisible, setWidgetModalVisible] = useState(false);
  const [commuteModalVisible, setCommuteModalVisible] = useState(false);
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [commuteOriginInput, setCommuteOriginInput] = useState('');
  const [commuteDestinationInput, setCommuteDestinationInput] = useState('');

  const resolvedTheme =
    theme === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : theme;
  const isDark = resolvedTheme === 'dark';
  const palette = useMemo(
    () =>
      isDark
        ? {
            background: '#020817',
            surface: '#111827',
            surfaceAlt: '#1F2937',
            border: '#334155',
            divider: '#1E293B',
            textPrimary: '#F8FAFC',
            textSecondary: '#CBD5E1',
            textMuted: '#94A3B8',
            overlay: 'rgba(2, 6, 23, 0.72)',
          }
        : {
            background: colors.background,
            surface: colors.white,
            surfaceAlt: colors.backgroundAlt,
            border: colors.border,
            divider: colors.divider,
            textPrimary: colors.textPrimary,
            textSecondary: colors.textSecondary,
            textMuted: colors.textMuted,
            overlay: 'rgba(0, 0, 0, 0.45)',
          },
    [isDark]
  );

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const [user, unit, languagePreference, routePreference, savedLayout, savedOrder, savedTheme] =
        await Promise.all([
          getCurrentUserProfile(),
          getTemperatureUnit(),
          getLanguage(),
          getCommuteRoute(),
          getWidgetLayoutPreferences(),
          getWidgetOrderPreferences(),
          getAppTheme(),
        ]);

      if (!mounted) {
        return;
      }

      if (user) {
        setProfileName(user.fullName || getPreferredDisplayName(user));
        setProfileEmail(user.email || '');
      }

      const normalizedLanguage = (languagePreference ?? 'en').toLowerCase();
      const nextLanguage = APP_LANGUAGE_OPTIONS.includes(normalizedLanguage as AppLanguage)
        ? (normalizedLanguage as AppLanguage)
        : 'en';

      setTemperatureUnitState(unit);
      setLanguageState(nextLanguage);
      setCommuteRouteState(routePreference);
      setWidgetLayoutState(savedLayout);
      setWidgetOrderState(savedOrder);
      setThemeState(savedTheme);
    };

    void load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (route?.params?.openCommuteRoute) {
      setCommuteOriginInput(commuteRoute?.origin ?? '');
      setCommuteDestinationInput(commuteRoute?.destination ?? '');
      setCommuteModalVisible(true);
      navigation?.setParams?.({ openCommuteRoute: undefined });
    }
  }, [commuteRoute, navigation, route?.params?.openCommuteRoute]);

  const themeLabel =
    theme === 'dark'
      ? t('settings.themeDark')
      : theme === 'light'
      ? t('settings.themeLight')
      : t('settings.themeSystem');

  const languageLabel = LANGUAGE_LABELS[language] ?? language.toUpperCase();
  const commuteRouteLabel = commuteRoute
    ? `${commuteRoute.origin} → ${commuteRoute.destination}`
    : t('settings.notSet');

  const sections: SettingsSection[] = useMemo(
    () => [
      {
        title: t('settings.account'),
        rows: [
          { action: 'profile', icon: 'person-outline', label: t('settings.profile'), hasChevron: true },
          { action: 'email', icon: 'mail-outline', label: t('settings.emailPassword'), hasChevron: true },
          { action: 'accounts', icon: 'link-outline', label: t('settings.connectedAccounts'), hasChevron: true },
        ],
      },
      {
        title: t('settings.digestPreferences'),
        rows: [
          { action: 'categories', icon: 'grid-outline', label: t('settings.categoriesTopics'), hasChevron: true },
          { action: 'feed-density', icon: 'options-outline', label: t('settings.feedDensity'), hasChevron: true },
          {
            action: 'temperature-unit',
            icon: 'thermometer-outline',
            label: t('settings.temperatureUnit'),
            value: temperatureUnit === 'C' ? t('settings.celsius') : t('settings.fahrenheit'),
          },
          {
            action: 'commute-route',
            icon: 'car-outline',
            label: t('settings.commuteRoute'),
            value: commuteRouteLabel,
            hasChevron: true,
          },
          {
            action: 'notification-schedule',
            icon: 'notifications-outline',
            label: t('settings.notificationSchedule'),
            hasChevron: true,
          },
          {
            action: 'test-notification',
            icon: 'paper-plane-outline',
            label: t('settings.testNotification'),
            hasChevron: true,
          },
          {
            action: 'widget-layout',
            icon: 'apps-outline',
            label: t('settings.widgetLayout'),
            hasChevron: true,
          },
        ],
      },
      {
        title: t('settings.privacyData'),
        rows: [
          { action: 'data-export', icon: 'download-outline', label: t('settings.dataExport'), hasChevron: true },
          {
            action: 'delete-account',
            icon: 'trash-outline',
            label: t('settings.deleteAccount'),
            hasChevron: true,
            isDestructive: true,
          },
          { action: 'privacy', icon: 'shield-outline', label: t('settings.privacyPolicy'), hasChevron: true },
          { action: 'terms', icon: 'document-text-outline', label: t('settings.termsOfService'), hasChevron: true },
        ],
      },
      {
        title: t('settings.app'),
        rows: [
          { action: 'theme', icon: 'moon-outline', label: t('settings.theme'), value: themeLabel },
          { action: 'language', icon: 'globe-outline', label: t('settings.language'), value: languageLabel, hasChevron: true },
          { action: 'about', icon: 'information-circle-outline', label: t('settings.about'), hasChevron: true },
          { action: 'version', icon: 'code-slash-outline', label: t('settings.version'), value: '1.0.0' },
        ],
      },
    ],
    [commuteRouteLabel, i18n.language, languageLabel, temperatureUnit, themeLabel, t]
  );

  const moveWidget = async (key: WidgetPreferenceKey, direction: -1 | 1) => {
    const currentIndex = widgetOrder.indexOf(key);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= widgetOrder.length) {
      return;
    }

    const next = [...widgetOrder];
    [next[currentIndex], next[nextIndex]] = [next[nextIndex], next[currentIndex]];
    setWidgetOrderState(next);
    await setWidgetOrderPreferences(next);
  };

  const toggleWidget = async (key: WidgetPreferenceKey, value: boolean) => {
    const next = { ...widgetLayout, [key]: value };
    setWidgetLayoutState(next);
    await setWidgetLayoutPreferences(next);
  };

  const cycleTheme = async () => {
    const next: AppTheme =
      theme === 'system' ? 'dark' : theme === 'dark' ? 'light' : 'system';
    setThemeState(next);
    await setAppTheme(next);
  };

  const handleSaveProfile = async () => {
    const nextName = profileName.trim();
    if (nextName.length < 2) {
      Alert.alert(
        t('settings.invalidName', { defaultValue: 'Invalid name' }),
        t('settings.invalidNameMessage', { defaultValue: 'Name must have at least 2 characters.' })
      );
      return;
    }
    await updateCurrentUserProfile({ fullName: nextName });
    setProfileModalVisible(false);
  };

  const handleSaveCommuteRoute = async () => {
    const origin = commuteOriginInput.trim();
    const destination = commuteDestinationInput.trim();
    if (!origin || !destination) {
      Alert.alert(t('settings.routeRequired'), t('settings.routeRequiredMessage'));
      return;
    }

    const nextRoute = { origin, destination };
    setCommuteRouteState(nextRoute);
    await setCommuteRoute(nextRoute);
    setCommuteModalVisible(false);
  };

  const handleClearCommuteRoute = async () => {
    await clearCommuteRoute();
    setCommuteRouteState(null);
    setCommuteOriginInput('');
    setCommuteDestinationInput('');
    setCommuteModalVisible(false);
  };

  const handleSignOut = async () => {
    await logout();
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      })
    );
  };

  const handleSelectLanguage = async (nextLanguage: AppLanguage) => {
    setLanguageState(nextLanguage);
    await applyLanguagePreference(nextLanguage);
    setLanguageModalVisible(false);
  };

  const handleRowPress = async (action: SettingsAction) => {
    switch (action) {
      case 'profile':
        setProfileModalVisible(true);
        return;
      case 'email':
        navigation.navigate('EmailLogin');
        return;
      case 'accounts':
        navigation.navigate('Integrations', { source: 'settings' });
        return;
      case 'categories':
        navigation.navigate('InterestsDiscovery', { source: 'settings' });
        return;
      case 'feed-density':
        navigation.navigate('FeedPreferences', { source: 'settings' });
        return;
      case 'temperature-unit': {
        const nextUnit: TemperatureUnit = temperatureUnit === 'C' ? 'F' : 'C';
        setTemperatureUnitState(nextUnit);
        await setTemperatureUnit(nextUnit);
        return;
      }
      case 'commute-route':
        setCommuteOriginInput(commuteRoute?.origin ?? '');
        setCommuteDestinationInput(commuteRoute?.destination ?? '');
        setCommuteModalVisible(true);
        return;
      case 'notification-schedule':
        navigation.navigate('NotificationSchedule', { context: 'app' });
        return;
      case 'test-notification': {
        const enabled = await sendPriceAlertTestNotification();
        Alert.alert(
          enabled ? t('settings.notificationSent') : t('settings.notificationsDisabled'),
          enabled
            ? t('settings.notificationSentMessage')
            : t('settings.notificationsDisabledMessage')
        );
        return;
      }
      case 'widget-layout':
        setWidgetModalVisible(true);
        return;
      case 'data-export':
        {
          const user = await getCurrentUserProfile();
          const [
            savedItems,
            digestHistory,
            newsCategoryPreferences,
            quoteFactPreferences,
            focusAreaSelections,
            socialPulsePreferences,
            digestSchedule,
          ] = await Promise.all([
            getSavedItems(),
            getDigestHistory(user?.id ?? 'guest'),
            getNewsCategoryPreferences(),
            getQuoteFactPreferences(),
            getFocusAreaSelections(),
            getSocialPulsePreferences(),
            getDigestSchedule(),
          ]);

          const insights = buildInsightsSnapshot({
            history: digestHistory,
            savedItems,
            inboxCount: 0,
            newsPreferences: newsCategoryPreferences,
            quoteFactPreferences,
            focusAreas: focusAreaSelections,
          });

          const topSections = Array.from(
            digestHistory.reduce((acc, event) => {
              const key = event.topic?.trim() || event.section.trim();
              acc.set(key, (acc.get(key) ?? 0) + 1);
              return acc;
            }, new Map<string, number>())
          )
            .sort((left, right) => right[1] - left[1])
            .slice(0, 10)
            .map(([name, count]) => ({ name, count }));

        await Share.share({
          title: t('settings.dataExportTitle'),
          message: JSON.stringify(
            {
              exportedAt: new Date().toISOString(),
              profile: user
                ? {
                    id: user.id,
                    email: user.email,
                    fullName: user.fullName,
                    displayName: getPreferredDisplayName(user),
                  }
                : null,
              theme,
              language,
              temperatureUnit,
              commuteRoute,
              digestSchedule,
              socialPulsePreferences,
              focusAreaSelections,
              newsCategoryPreferences,
              quoteFactPreferences,
              widgetLayout,
              widgetOrder,
              insights,
              activity: {
                historyEvents: digestHistory.length,
                savedItemsCount: savedItems.length,
                topSections,
                recentSavedItems: savedItems.slice(0, 10).map((item) => ({
                  id: item.id,
                  type: item.type,
                  title: item.title,
                  savedAt: item.savedAt,
                })),
              },
            },
            null,
            2
          ),
        });
        return;
        }
      case 'delete-account':
        Alert.alert(
          t('settings.deleteAccountTitle'),
          t('settings.deleteAccountMessage'),
          [
            { text: t('settings.cancel'), style: 'cancel' },
            {
              text: t('settings.deleteAccount'),
              style: 'destructive',
              onPress: async () => {
                await deleteCurrentAccount();
                navigation.dispatch(
                  CommonActions.reset({
                    index: 0,
                    routes: [{ name: 'Login' }],
                  })
                );
              },
            },
          ]
        );
        return;
      case 'privacy':
        Alert.alert(t('settings.privacyPolicy'), t('settings.privacyPolicyMessage'));
        return;
      case 'terms':
        Alert.alert(t('settings.termsOfService'), t('settings.termsMessage'));
        return;
      case 'theme':
        await cycleTheme();
        return;
      case 'language':
        setLanguageModalVisible(true);
        return;
      case 'about':
        Alert.alert(t('settings.aboutBriefly'), t('settings.brieflyVersion'));
        return;
      case 'version':
      default:
        return;
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={[styles.topBar, { backgroundColor: palette.surface, borderBottomColor: palette.divider }]}>
        <TouchableOpacity style={styles.topBarButton} onPress={() => navigation?.goBack?.()}>
          <Ionicons name="arrow-back" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: palette.textPrimary }]}>{t('settings.title')}</Text>
        <View style={styles.topBarPlaceholder} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {sections.map((section) => (
          <View key={section.title} style={styles.sectionContainer}>
            <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>{section.title.toUpperCase()}</Text>
            <View style={[styles.sectionCard, shadows.card, { backgroundColor: palette.surface }]}>
              {section.rows.map((row, index) => (
                <TouchableOpacity
                  key={row.label}
                  style={[
                    styles.settingsRow,
                    index < section.rows.length - 1 && styles.settingsRowBorder,
                    index < section.rows.length - 1 && { borderBottomColor: palette.divider },
                  ]}
                  activeOpacity={0.75}
                  onPress={() => void handleRowPress(row.action)}
                >
                  <View style={styles.rowLeft}>
                    <Ionicons
                      name={row.icon}
                      size={22}
                      color={row.isDestructive ? colors.error : colors.primary}
                    />
                    <Text
                      style={[
                        styles.rowLabel,
                        { color: row.isDestructive ? colors.error : palette.textPrimary },
                      ]}
                    >
                      {row.label}
                    </Text>
                  </View>
                  <View style={styles.rowRight}>
                    {row.value ? (
                      <Text style={[styles.rowValue, { color: palette.textMuted }]} numberOfLines={1}>
                        {row.value}
                      </Text>
                    ) : null}
                    {row.hasChevron ? (
                      <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <TouchableOpacity style={styles.signOutButton} onPress={() => void handleSignOut()}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.signOutText}>{t('settings.signOut')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={profileModalVisible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <KeyboardAvoidingView
            style={styles.modalKeyboardWrap}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={12}
          >
            <View style={[styles.modalContent, { backgroundColor: palette.surface }]}>
              <View style={[styles.modalHeader, { borderBottomColor: palette.divider }]}>
                <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>{t('settings.editProfile')}</Text>
                <TouchableOpacity onPress={() => setProfileModalVisible(false)}>
                  <Ionicons name="close" size={24} color={palette.textPrimary} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalBody}>
                <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>{t('settings.displayName')}</Text>
                <TextInput
                  style={[styles.modalInput, { color: palette.textPrimary, backgroundColor: palette.surface, borderColor: palette.border }]}
                  value={profileName}
                  onChangeText={setProfileName}
                  placeholder={t('settings.yourNamePlaceholder')}
                  placeholderTextColor={palette.textMuted}
                />
                <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>{t('settings.email')}</Text>
                <TextInput
                  style={[
                    styles.modalInput,
                    styles.inputDisabled,
                    { backgroundColor: palette.surfaceAlt, color: palette.textMuted, borderColor: palette.border },
                  ]}
                  value={profileEmail}
                  editable={false}
                  placeholderTextColor={palette.textMuted}
                />
                <TouchableOpacity style={styles.modalSaveButton} onPress={() => void handleSaveProfile()}>
                  <Text style={styles.modalSaveText}>{t('settings.saveChanges')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal visible={widgetModalVisible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: palette.surface }]}>
            <View style={[styles.modalHeader, { borderBottomColor: palette.divider }]}>
              <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>{t('settings.widgetLayout')}</Text>
              <TouchableOpacity onPress={() => setWidgetModalVisible(false)}>
                <Ionicons name="close" size={24} color={palette.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.widgetModalScroll} contentContainerStyle={styles.widgetModalContent} showsVerticalScrollIndicator={false}>
              <Text style={[styles.widgetHint, { color: palette.textSecondary }]}>
                {t('settings.widgetHint', {
                  defaultValue: 'Toggle widgets and move them up or down to change Home order.',
                })}
              </Text>

              {widgetOrder.map((widgetKey, index) => {
                const widget = WIDGET_METADATA[widgetKey];
                return (
                  <View key={widgetKey} style={[styles.widgetRow, { borderBottomColor: palette.divider }]}>
                    <View style={styles.widgetRowLeft}>
                      <Ionicons name={widget.icon} size={20} color={colors.primary} />
                      <Text style={[styles.widgetLabel, { color: palette.textPrimary }]}>
                        {t(widget.labelKey)}
                      </Text>
                    </View>
                    <View style={styles.widgetRowRight}>
                      <TouchableOpacity
                        style={styles.widgetOrderButton}
                        onPress={() => void moveWidget(widgetKey, -1)}
                        disabled={index === 0}
                      >
                        <Ionicons name="chevron-up" size={18} color={index === 0 ? palette.textMuted : colors.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.widgetOrderButton}
                        onPress={() => void moveWidget(widgetKey, 1)}
                        disabled={index === widgetOrder.length - 1}
                      >
                        <Ionicons
                          name="chevron-down"
                          size={18}
                          color={index === widgetOrder.length - 1 ? palette.textMuted : colors.primary}
                        />
                      </TouchableOpacity>
                      <Switch
                        value={widgetLayout[widgetKey]}
                        onValueChange={(value) => void toggleWidget(widgetKey, value)}
                        trackColor={{ false: palette.border, true: colors.primaryLight }}
                        thumbColor={widgetLayout[widgetKey] ? colors.primary : palette.textMuted}
                      />
                    </View>
                  </View>
                );
              })}

              <TouchableOpacity style={styles.modalSaveButton} onPress={() => setWidgetModalVisible(false)}>
                <Text style={styles.modalSaveText}>{t('settings.done')}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={commuteModalVisible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <KeyboardAvoidingView
            style={styles.modalKeyboardWrap}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={12}
          >
            <View style={[styles.modalContent, { backgroundColor: palette.surface }]}>
              <View style={[styles.modalHeader, { borderBottomColor: palette.divider }]}>
                <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>{t('settings.commuteRoute')}</Text>
                <TouchableOpacity onPress={() => setCommuteModalVisible(false)}>
                  <Ionicons name="close" size={24} color={palette.textPrimary} />
                </TouchableOpacity>
              </View>
              <View style={styles.modalBody}>
                <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>{t('settings.origin')}</Text>
                <TextInput
                  style={[styles.modalInput, { color: palette.textPrimary, backgroundColor: palette.surface, borderColor: palette.border }]}
                  value={commuteOriginInput}
                  onChangeText={setCommuteOriginInput}
                  placeholder={t('settings.originPlaceholder')}
                  placeholderTextColor={palette.textMuted}
                />
                <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>{t('settings.destination')}</Text>
                <TextInput
                  style={[styles.modalInput, { color: palette.textPrimary, backgroundColor: palette.surface, borderColor: palette.border }]}
                  value={commuteDestinationInput}
                  onChangeText={setCommuteDestinationInput}
                  placeholder={t('settings.destinationPlaceholder')}
                  placeholderTextColor={palette.textMuted}
                />
                <TouchableOpacity style={styles.modalSaveButton} onPress={() => void handleSaveCommuteRoute()}>
                  <Text style={styles.modalSaveText}>{t('settings.saveRoute')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalClearButton, { borderColor: palette.border }]} onPress={() => void handleClearCommuteRoute()}>
                  <Text style={[styles.modalClearText, { color: palette.textSecondary }]}>{t('settings.clearRoute')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal visible={languageModalVisible} animationType="slide" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalContent, { backgroundColor: palette.surface }]}>
            <View style={[styles.modalHeader, { borderBottomColor: palette.divider }]}>
              <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>{t('settings.selectLanguage')}</Text>
              <TouchableOpacity onPress={() => setLanguageModalVisible(false)}>
                <Ionicons name="close" size={24} color={palette.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.languageList} showsVerticalScrollIndicator={false}>
              {APP_LANGUAGE_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[styles.languageRow, { borderBottomColor: palette.divider }]}
                  onPress={() => void handleSelectLanguage(option)}
                >
                  <Text style={[styles.languageLabel, { color: palette.textPrimary }]}>
                    {LANGUAGE_LABELS[option]}
                  </Text>
                  {language === option ? (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  topBarButton: {
    padding: spacing.xs,
  },
  topBarTitle: {
    ...typography.headingS,
  },
  topBarPlaceholder: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing['5xl'],
  },
  sectionContainer: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  sectionTitle: {
    ...typography.label,
    marginBottom: spacing.sm,
    paddingLeft: spacing.xs,
  },
  sectionCard: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 54,
  },
  settingsRowBorder: {
    borderBottomWidth: 1,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rowLabel: {
    ...typography.bodyL,
    marginLeft: spacing.md,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '45%',
  },
  rowValue: {
    ...typography.bodyM,
    marginRight: spacing.xs,
    textAlign: 'right',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    marginTop: spacing['3xl'],
  },
  signOutText: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.error,
    marginLeft: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalKeyboardWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
  },
  modalTitle: {
    ...typography.headingS,
  },
  modalBody: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  inputLabel: {
    ...typography.bodyS,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  modalInput: {
    ...typography.bodyM,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  inputDisabled: {
    opacity: 0.75,
  },
  modalSaveButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  modalSaveText: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.white,
  },
  modalClearButton: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  modalClearText: {
    ...typography.bodyM,
    fontWeight: '600',
  },
  widgetModalScroll: {
    maxHeight: '75%',
  },
  widgetModalContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  widgetHint: {
    ...typography.bodyM,
    marginBottom: spacing.lg,
  },
  widgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  widgetRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  widgetRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  widgetLabel: {
    ...typography.bodyM,
    marginLeft: spacing.md,
  },
  widgetOrderButton: {
    padding: spacing.xs,
    marginRight: spacing.xs,
  },
  languageList: {
    maxHeight: '70%',
  },
  languageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  languageLabel: {
    ...typography.bodyL,
  },
});

export default SettingsScreen;
