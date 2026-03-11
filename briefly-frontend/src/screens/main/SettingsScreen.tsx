import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Share, Modal, TextInput, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions } from '@react-navigation/native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { logout, getCurrentUserProfile, getPreferredDisplayName } from '../../services/authService';
import { APP_LANGUAGE_OPTIONS, applyLanguagePreference, type AppLanguage } from '../../i18n';
import {
  clearCommuteRoute,
  getCommuteRoute,
  getLanguage,
  getTemperatureUnit,
  setCommuteRoute,
  setTemperatureUnit,
  type CommuteRoute,
  type TemperatureUnit,
} from '../../services/preferencesService';
import { enablePriceAlerts } from '../../services/notificationService';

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
  | 'email-providers'
  | 'calendar'
  | 'task-manager'
  | 'social-accounts'
  | 'data-export'
  | 'delete-account'
  | 'privacy'
  | 'terms'
  | 'theme'
  | 'language'
  | 'about'
  | 'version'
  | 'test-notification';

interface SettingsRow {
  icon: string;
  label: string;
  action: SettingsAction;
  value?: string;
  hasChevron?: boolean;
  isDestructive?: boolean;
}

interface SettingsSection {
  title: string;
  rows: SettingsRow[];
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation, route }) => {
  const [theme, setTheme] = useState<'System' | 'Light' | 'Dark'>('System');
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [widgetModalVisible, setWidgetModalVisible] = useState(false);
  const [commuteModalVisible, setCommuteModalVisible] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [temperatureUnit, setTemperatureUnitState] = useState<TemperatureUnit>('C');
  const [commuteRoute, setCommuteRouteState] = useState<CommuteRoute | null>(null);
  const [commuteOriginInput, setCommuteOriginInput] = useState('');
  const [commuteDestinationInput, setCommuteDestinationInput] = useState('');

  const [widgetToggles, setWidgetToggles] = useState({
    morningBriefing: true,
    dailyPulse: true,
    newsSignals: true,
    emailDigest: true,
    quoteOfDay: true,
    dailyFact: true,
  });

  useEffect(() => {
    const loadProfile = async () => {
      const user = await getCurrentUserProfile();
      if (user) {
        setProfileName(getPreferredDisplayName(user));
        setProfileEmail(user.email || '');
      }

      const unit = await getTemperatureUnit();
      setTemperatureUnitState(unit);
      const lang = await getLanguage();
      const normalizedLang = (lang ?? 'en').toLowerCase();
      const nextLang = APP_LANGUAGE_OPTIONS.includes(normalizedLang as AppLanguage)
        ? (normalizedLang as AppLanguage)
        : 'en';
      setLanguageState(nextLang);
      const routePreference = await getCommuteRoute();
      setCommuteRouteState(routePreference);
    };
    loadProfile();
  }, []);

  const openCommuteRouteModal = () => {
    setCommuteOriginInput(commuteRoute?.origin ?? '');
    setCommuteDestinationInput(commuteRoute?.destination ?? '');
    setCommuteModalVisible(true);
  };

  useEffect(() => {
    if (route?.params?.openCommuteRoute) {
      openCommuteRouteModal();
      navigation?.setParams?.({ openCommuteRoute: undefined });
    }
    // route param acts as one-shot modal trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route?.params?.openCommuteRoute]);

  const commuteRouteLabel = commuteRoute
    ? `${commuteRoute.origin} → ${commuteRoute.destination}`
    : 'Not set';

  const sections: SettingsSection[] = useMemo(
    () => [
      {
        title: 'Account',
        rows: [
          { icon: 'person-outline', label: 'Profile', action: 'profile', hasChevron: true },
          { icon: 'mail-outline', label: 'Email & Password', action: 'email', hasChevron: true },
          { icon: 'link-outline', label: 'Connected Accounts', action: 'accounts', hasChevron: true },
        ],
      },
      {
        title: 'Digest Preferences',
        rows: [
          { icon: 'grid-outline', label: 'Categories & Topics', action: 'categories', hasChevron: true },
          { icon: 'options-outline', label: 'Feed Density', action: 'feed-density', hasChevron: true },
          {
            icon: 'thermometer-outline',
            label: 'Temperature Unit',
            action: 'temperature-unit',
            value: temperatureUnit === 'C' ? 'Celsius' : 'Fahrenheit',
          },
          {
            icon: 'car-outline',
            label: 'Commute Route',
            action: 'commute-route',
            value: commuteRouteLabel,
            hasChevron: true,
          },
          { icon: 'notifications-outline', label: 'Notification Schedule', action: 'notification-schedule', hasChevron: true },
          { icon: 'paper-plane-outline', label: 'Test Notification', action: 'test-notification', hasChevron: true },
          { icon: 'apps-outline', label: 'Widget Layout', action: 'widget-layout', hasChevron: true },
        ],
      },
      {
        title: 'Integrations',
        rows: [
          { icon: 'mail-outline', label: 'Email Providers', action: 'email-providers', hasChevron: true },
          { icon: 'calendar-outline', label: 'Calendar', action: 'calendar', hasChevron: true },
          { icon: 'checkbox-outline', label: 'Task Manager', action: 'task-manager', hasChevron: true },
          { icon: 'people-outline', label: 'Social Accounts', action: 'social-accounts', hasChevron: true },
        ],
      },
      {
        title: 'Privacy & Data',
        rows: [
          { icon: 'download-outline', label: 'Data Export', action: 'data-export', hasChevron: true },
          { icon: 'trash-outline', label: 'Delete Account', action: 'delete-account', hasChevron: true, isDestructive: true },
          { icon: 'shield-outline', label: 'Privacy Policy', action: 'privacy', hasChevron: true },
          { icon: 'document-text-outline', label: 'Terms of Service', action: 'terms', hasChevron: true },
        ],
      },
      {
        title: 'App',
        rows: [
          { icon: 'moon-outline', label: 'Theme', action: 'theme', value: theme },
          { icon: 'globe-outline', label: 'Language', action: 'language', value: language.toUpperCase() },
          { icon: 'information-circle-outline', label: 'About', action: 'about', hasChevron: true },
          { icon: 'code-slash-outline', label: 'Version', action: 'version', value: '1.0.0' },
        ],
      },
    ],
    [commuteRouteLabel, language, temperatureUnit, theme]
  );

  const cycleTheme = () => {
    setTheme((prev) => (prev === 'System' ? 'Light' : prev === 'Light' ? 'Dark' : 'System'));
  };

  const cycleLanguage = async () => {
    const options = [...APP_LANGUAGE_OPTIONS];
    const index = options.indexOf(language);
    const next = options[(index + 1) % options.length];
    await applyLanguagePreference(next);
    setLanguageState(next);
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
      case 'email-providers':
      case 'calendar':
      case 'task-manager':
      case 'social-accounts':
        navigation.navigate('Integrations');
        return;
      case 'categories':
        navigation.navigate('InterestsDiscovery');
        return;
      case 'feed-density':
        navigation.navigate('FeedPreferences');
        return;
      case 'temperature-unit': {
        const nextUnit: TemperatureUnit = temperatureUnit === 'F' ? 'C' : 'F';
        await setTemperatureUnit(nextUnit);
        setTemperatureUnitState(nextUnit);
        return;
      }
      case 'commute-route':
        openCommuteRouteModal();
        return;
      case 'notification-schedule':
        navigation.navigate('NotificationSchedule', { context: 'app' });
        return;
      case 'test-notification': {
        const enabled = await enablePriceAlerts();
        Alert.alert(
          enabled ? 'Notification sent' : 'Notifications disabled',
          enabled
            ? 'A test local notification was scheduled.'
            : 'Enable notifications in iOS settings to receive alerts.'
        );
        return;
      }
      case 'widget-layout':
        setWidgetModalVisible(true);
        return;
      case 'data-export': {
        const payload = {
          exportedAt: new Date().toISOString(),
          theme,
          language,
        };
        await Share.share({
          message: JSON.stringify(payload, null, 2),
          title: 'Briefly Data Export',
        });
        return;
      }
      case 'delete-account':
        Alert.alert(
          'Delete account',
          'This action is irreversible. Backend endpoint wiring is required before permanent deletion.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Understood', style: 'destructive' },
          ]
        );
        return;
      case 'privacy':
        Alert.alert('Privacy Policy', 'Privacy policy screen is ready for legal content.');
        return;
      case 'terms':
        Alert.alert('Terms of Service', 'Terms screen is ready for legal content.');
        return;
      case 'theme':
        cycleTheme();
        return;
      case 'language':
        await cycleLanguage();
        return;
      case 'about':
        Alert.alert('About Briefly', 'Briefly v1.0.0');
        return;
      case 'version':
      default:
        return;
    }
  };

  const handleSaveCommuteRoute = async () => {
    const origin = commuteOriginInput.trim();
    const destination = commuteDestinationInput.trim();
    if (!origin || !destination) {
      Alert.alert('Route required', 'Enter both origin and destination.');
      return;
    }

    const nextRoute = { origin, destination };
    await setCommuteRoute(nextRoute);
    setCommuteRouteState(nextRoute);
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topBarButton} onPress={() => navigation?.goBack?.()}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Settings</Text>
        <View style={styles.topBarPlaceholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {sections.map((section) => (
          <View key={section.title} style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>{section.title.toUpperCase()}</Text>
            <View style={[styles.sectionCard, shadows.card]}>
              {section.rows.map((row, index) => (
                <TouchableOpacity
                  key={row.label}
                  style={[
                    styles.settingsRow,
                    index < section.rows.length - 1 && styles.settingsRowBorder,
                  ]}
                  activeOpacity={0.7}
                  onPress={() => handleRowPress(row.action)}
                >
                  <View style={styles.rowLeft}>
                    <Ionicons
                      name={row.icon as any}
                      size={22}
                      color={row.isDestructive ? colors.error : colors.primary}
                    />
                    <Text
                      style={[
                        styles.rowLabel,
                        row.isDestructive && styles.rowLabelDestructive,
                      ]}
                    >
                      {row.label}
                    </Text>
                  </View>
                  <View style={styles.rowRight}>
                    {row.value && (
                      <Text style={styles.rowValue}>{row.value}</Text>
                    )}
                    {row.hasChevron && (
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.textMuted}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Profile Editor Modal */}
      <Modal visible={profileModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setProfileModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Display Name</Text>
              <TextInput
                style={styles.modalInput}
                value={profileName}
                onChangeText={setProfileName}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={[styles.modalInput, styles.inputDisabled]}
                value={profileEmail}
                editable={false}
                placeholderTextColor={colors.textMuted}
              />
              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={() => setProfileModalVisible(false)}
              >
                <Text style={styles.modalSaveText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Widget Layout Modal */}
      <Modal visible={widgetModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Widget Layout</Text>
              <TouchableOpacity onPress={() => setWidgetModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.widgetHint}>Toggle widgets on your Home dashboard</Text>
              {([
                { key: 'morningBriefing', label: 'Morning Briefing', icon: 'sunny-outline' },
                { key: 'dailyPulse', label: 'Daily Pulse', icon: 'pulse-outline' },
                { key: 'newsSignals', label: 'News Signals', icon: 'newspaper-outline' },
                { key: 'emailDigest', label: 'Email Digest', icon: 'mail-outline' },
                { key: 'quoteOfDay', label: 'Quote of the Day', icon: 'chatbubble-outline' },
                { key: 'dailyFact', label: 'Daily Fact', icon: 'bulb-outline' },
              ] as const).map((widget) => (
                <View key={widget.key} style={styles.widgetRow}>
                  <View style={styles.widgetRowLeft}>
                    <Ionicons name={widget.icon} size={20} color={colors.primary} />
                    <Text style={styles.widgetLabel}>{widget.label}</Text>
                  </View>
                  <Switch
                    value={widgetToggles[widget.key]}
                    onValueChange={(val) =>
                      setWidgetToggles((prev) => ({ ...prev, [widget.key]: val }))
                    }
                    trackColor={{ false: colors.border, true: colors.primaryLight }}
                    thumbColor={widgetToggles[widget.key] ? colors.primary : colors.textMuted}
                  />
                </View>
              ))}
              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={() => setWidgetModalVisible(false)}
              >
                <Text style={styles.modalSaveText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={commuteModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Commute Route</Text>
              <TouchableOpacity onPress={() => setCommuteModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Origin</Text>
              <TextInput
                style={styles.modalInput}
                value={commuteOriginInput}
                onChangeText={setCommuteOriginInput}
                placeholder="Home, office, or city"
                placeholderTextColor={colors.textMuted}
              />
              <Text style={styles.inputLabel}>Destination</Text>
              <TextInput
                style={styles.modalInput}
                value={commuteDestinationInput}
                onChangeText={setCommuteDestinationInput}
                placeholder="Destination address"
                placeholderTextColor={colors.textMuted}
              />
              <TouchableOpacity style={styles.modalSaveButton} onPress={handleSaveCommuteRoute}>
                <Text style={styles.modalSaveText}>Save Route</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalClearButton} onPress={handleClearCommuteRoute}>
                <Text style={styles.modalClearText}>Clear Route</Text>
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  topBarButton: {
    padding: spacing.xs,
  },
  topBarTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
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
    color: colors.textMuted,
    marginBottom: spacing.sm,
    paddingLeft: spacing.xs,
  },
  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: 52,
  },
  settingsRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rowLabel: {
    ...typography.bodyL,
    color: colors.textPrimary,
    marginLeft: spacing.md,
  },
  rowLabelDestructive: {
    color: colors.error,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowValue: {
    ...typography.bodyM,
    color: colors.textMuted,
    marginRight: spacing.xs,
    maxWidth: 170,
    textAlign: 'right',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    marginTop: spacing['3xl'],
    marginBottom: spacing.xl,
  },
  signOutText: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.error,
    marginLeft: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  modalBody: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  inputLabel: {
    ...typography.bodyS,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  modalInput: {
    ...typography.bodyM,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  inputDisabled: {
    backgroundColor: colors.backgroundAlt,
    color: colors.textMuted,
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
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  modalClearText: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  widgetHint: {
    ...typography.bodyM,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  widgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  widgetRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  widgetLabel: {
    ...typography.bodyM,
    color: colors.textPrimary,
    marginLeft: spacing.md,
  },
});

export default SettingsScreen;
