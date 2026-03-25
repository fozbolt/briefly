import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button } from '../../components/common';
import { loginWithOAuth } from '../../services/authService';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

interface GoogleOAuthScreenProps {
  navigation: NativeStackNavigationProp<Record<string, object | undefined>>;
}

export const GoogleOAuthScreen: React.FC<GoogleOAuthScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const [isLoading, setIsLoading] = useState(false);

  const handleCancel = () => {
    navigation.goBack();
  };

  const handleAllow = async () => {
    setIsLoading(true);
    try {
      await loginWithOAuth('google');
      navigation.navigate('SetupComplete');
    } catch {
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('setup.googleOAuth.loginFailed', {
          defaultValue: 'Google sign-in failed. Please try again.',
        })
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Close Button */}
        <TouchableOpacity onPress={handleCancel} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={palette.textPrimary} />
        </TouchableOpacity>

        {/* Title */}
        <Text style={[styles.title, { color: palette.textPrimary }]}>{t('setup.googleOAuth.signIn')}</Text>

        {/* Logo Area */}
        <View style={styles.logoContainer}>
          <View
            style={[
              styles.logoInner,
              { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
            ]}
          >
            <Ionicons name="sparkles" size={28} color={colors.primary} />
            <View style={[styles.googleIconCircle, { backgroundColor: palette.surface }]}>
              <Text style={styles.googleG}>G</Text>
            </View>
          </View>
        </View>

        {/* Main Heading */}
        <Text style={[styles.heading, { color: palette.textPrimary }]}>
          {t('setup.googleOAuth.heading')}
        </Text>

        {/* Email */}
        <Text style={[styles.emailText, { color: palette.textSecondary }]}>your-email@gmail.com</Text>

        {/* Permissions Section */}
        <Text style={[styles.permissionsHeading, { color: palette.textPrimary }]}>{t('setup.googleOAuth.permissionsHeading')}</Text>

        {/* Permission Row 1 */}
        <View style={styles.permissionRow}>
          <View
            style={[
              styles.permissionIcon,
              { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
            ]}
          >
            <Ionicons name="mail" size={20} color={colors.primary} />
          </View>
          <View style={styles.permissionContent}>
            <Text style={[styles.permissionTitle, { color: palette.textPrimary }]}>{t('setup.googleOAuth.readEmails')}</Text>
            <Text style={[styles.permissionSubtitle, { color: palette.textSecondary }]}>
              {t('setup.googleOAuth.readEmailsSubtitle')}
            </Text>
          </View>
        </View>

        {/* Permission Row 2 */}
        <View style={styles.permissionRow}>
          <View
            style={[
              styles.permissionIcon,
              { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
            ]}
          >
            <Ionicons name="calendar" size={20} color={colors.primary} />
          </View>
          <View style={styles.permissionContent}>
            <Text style={[styles.permissionTitle, { color: palette.textPrimary }]}>{t('setup.googleOAuth.seeCalendar')}</Text>
            <Text style={[styles.permissionSubtitle, { color: palette.textSecondary }]}>
              {t('setup.googleOAuth.seeCalendarSubtitle')}
            </Text>
          </View>
        </View>

        {/* Legal Text */}
        <View
          style={[
            styles.legalContainer,
            { backgroundColor: palette.surfaceAlt },
          ]}
        >
          <Text style={[styles.legalText, { color: palette.textSecondary }]}>
            {t('setup.googleOAuth.legalText')}
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            title={t('setup.googleOAuth.cancel')}
            onPress={handleCancel}
            variant="outline"
            style={styles.cancelButton}
          />
          <Button
            title={t('setup.googleOAuth.allowAccess')}
            onPress={handleAllow}
            variant="primary"
            loading={isLoading}
            disabled={isLoading}
            style={styles.allowButton}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerSecure}>
            <Ionicons name="lock-closed" size={14} color={palette.textMuted} />
            <Text style={[styles.footerText, { color: palette.textMuted }]}>{t('setup.googleOAuth.secureConnection')}</Text>
          </View>
          <View style={styles.footerLinks}>
            <Text style={[styles.footerLink, { color: palette.textMuted }]}>{t('setup.googleOAuth.help')}</Text>
            <Text style={[styles.footerDot, { color: palette.textMuted }]}>  ·  </Text>
            <Text style={[styles.footerLink, { color: palette.textMuted }]}>{t('setup.googleOAuth.privacy')}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing['2xl'],
    paddingTop: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  closeButton: {
    alignSelf: 'flex-start',
    padding: spacing.xs,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.headingS,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing['2xl'],
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: spacing['2xl'],
  },
  logoInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
    ...shadows.card,
  },
  googleG: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4285F4',
  },
  heading: {
    ...typography.headingM,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  emailText: {
    ...typography.bodyM,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing['2xl'],
  },
  permissionsHeading: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
  },
  permissionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    marginTop: 2,
  },
  permissionContent: {
    flex: 1,
  },
  permissionTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  permissionSubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  legalContainer: {
    backgroundColor: colors.backgroundAlt,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing['2xl'],
  },
  legalText: {
    ...typography.bodyS,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  legalLink: {
    color: colors.link,
    fontWeight: '500',
  },
  buttonContainer: {
    gap: spacing.md,
    marginBottom: spacing['2xl'],
  },
  cancelButton: {
    // uses outline variant defaults
  },
  allowButton: {
    // uses primary variant defaults
  },
  footer: {
    alignItems: 'center',
    paddingTop: spacing.lg,
  },
  footerSecure: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  footerText: {
    ...typography.bodyS,
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  footerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerLink: {
    ...typography.bodyS,
    color: colors.textMuted,
    fontWeight: '500',
  },
  footerDot: {
    ...typography.bodyS,
    color: colors.textMuted,
  },
});

export default GoogleOAuthScreen;
