import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

interface SettingsScreenProps {
  navigation: any;
}

interface SettingsRow {
  icon: string;
  label: string;
  value?: string;
  hasChevron?: boolean;
  isDestructive?: boolean;
}

interface SettingsSection {
  title: string;
  rows: SettingsRow[];
}

const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    title: 'Account',
    rows: [
      { icon: 'person-outline', label: 'Profile', hasChevron: true },
      { icon: 'mail-outline', label: 'Email & Password', hasChevron: true },
      { icon: 'link-outline', label: 'Connected Accounts', hasChevron: true },
    ],
  },
  {
    title: 'Digest Preferences',
    rows: [
      { icon: 'grid-outline', label: 'Categories & Topics', hasChevron: true },
      { icon: 'options-outline', label: 'Feed Density', hasChevron: true },
      { icon: 'notifications-outline', label: 'Notification Schedule', hasChevron: true },
      { icon: 'apps-outline', label: 'Widget Layout', hasChevron: true },
    ],
  },
  {
    title: 'Integrations',
    rows: [
      { icon: 'mail-outline', label: 'Email Providers', hasChevron: true },
      { icon: 'calendar-outline', label: 'Calendar', hasChevron: true },
      { icon: 'checkbox-outline', label: 'Task Manager', hasChevron: true },
      { icon: 'people-outline', label: 'Social Accounts', hasChevron: true },
    ],
  },
  {
    title: 'Privacy & Data',
    rows: [
      { icon: 'download-outline', label: 'Data Export', hasChevron: true },
      { icon: 'trash-outline', label: 'Delete Account', hasChevron: true, isDestructive: true },
      { icon: 'shield-outline', label: 'Privacy Policy', hasChevron: true },
      { icon: 'document-text-outline', label: 'Terms of Service', hasChevron: true },
    ],
  },
  {
    title: 'App',
    rows: [
      { icon: 'moon-outline', label: 'Theme', value: 'System Default' },
      { icon: 'globe-outline', label: 'Language', value: 'English' },
      { icon: 'information-circle-outline', label: 'About', hasChevron: true },
      { icon: 'code-slash-outline', label: 'Version', value: '1.0.0' },
    ],
  },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ navigation }) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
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
        {SETTINGS_SECTIONS.map((section) => (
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
                  activeOpacity={0.6}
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

        {/* Sign Out Button */}
        <TouchableOpacity style={styles.signOutButton}>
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
