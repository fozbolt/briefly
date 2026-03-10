import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions } from '@react-navigation/native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { logout } from '../../services/authService';

interface SettingsScreenProps {
  navigation: any;
}

type SettingsAction =
  | 'profile'
  | 'email'
  | 'accounts'
  | 'categories'
  | 'feed-density'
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
  | 'version';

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

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation }) => {
  const [theme, setTheme] = useState<'System' | 'Light' | 'Dark'>('System');
  const [language, setLanguage] = useState<'English' | 'German' | 'Spanish'>('English');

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
          { icon: 'notifications-outline', label: 'Notification Schedule', action: 'notification-schedule', hasChevron: true },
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
          { icon: 'globe-outline', label: 'Language', action: 'language', value: language },
          { icon: 'information-circle-outline', label: 'About', action: 'about', hasChevron: true },
          { icon: 'code-slash-outline', label: 'Version', action: 'version', value: '1.0.0' },
        ],
      },
    ],
    [language, theme]
  );

  const cycleTheme = () => {
    setTheme((prev) => (prev === 'System' ? 'Light' : prev === 'Light' ? 'Dark' : 'System'));
  };

  const cycleLanguage = () => {
    setLanguage((prev) => (prev === 'English' ? 'German' : prev === 'German' ? 'Spanish' : 'English'));
  };

  const handleRowPress = async (action: SettingsAction) => {
    switch (action) {
      case 'profile':
        Alert.alert('Profile', 'Profile editor is ready for backend user data.');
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
      case 'notification-schedule':
        navigation.navigate('NotificationSchedule');
        return;
      case 'widget-layout':
        Alert.alert('Widget Layout', 'Widget layout customization is enabled in the next iteration.');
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
        cycleLanguage();
        return;
      case 'about':
        Alert.alert('About Briefly', 'Briefly v1.0.0');
        return;
      case 'version':
      default:
        return;
    }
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
});

export default SettingsScreen;
