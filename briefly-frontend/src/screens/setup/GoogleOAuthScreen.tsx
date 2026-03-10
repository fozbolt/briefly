import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button } from '../../components/common';
import { loginWithOAuth } from '../../services/authService';

interface GoogleOAuthScreenProps {
  navigation: any;
}

export const GoogleOAuthScreen: React.FC<GoogleOAuthScreenProps> = ({ navigation }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleCancel = () => {
    navigation.goBack();
  };

  const handleAllow = async () => {
    setIsLoading(true);
    try {
      await loginWithOAuth('google');
      navigation.navigate('SetupComplete');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Close Button */}
        <TouchableOpacity onPress={handleCancel} style={styles.closeButton}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </TouchableOpacity>

        {/* Title */}
        <Text style={styles.title}>Sign in with Google</Text>

        {/* Logo Area */}
        <View style={styles.logoContainer}>
          <View style={styles.logoInner}>
            <Ionicons name="sparkles" size={28} color={colors.primary} />
            <View style={styles.googleIconCircle}>
              <Text style={styles.googleG}>G</Text>
            </View>
          </View>
        </View>

        {/* Main Heading */}
        <Text style={styles.heading}>
          Briefly wants to access your Google Account
        </Text>

        {/* Email */}
        <Text style={styles.emailText}>alex.jordan@gmail.com</Text>

        {/* Permissions Section */}
        <Text style={styles.permissionsHeading}>Briefly will be able to:</Text>

        {/* Permission Row 1 */}
        <View style={styles.permissionRow}>
          <View style={styles.permissionIcon}>
            <Ionicons name="mail" size={20} color={colors.primary} />
          </View>
          <View style={styles.permissionContent}>
            <Text style={styles.permissionTitle}>Read your emails</Text>
            <Text style={styles.permissionSubtitle}>
              Allow Briefly to scan messages for summarization
            </Text>
          </View>
        </View>

        {/* Permission Row 2 */}
        <View style={styles.permissionRow}>
          <View style={styles.permissionIcon}>
            <Ionicons name="calendar" size={20} color={colors.primary} />
          </View>
          <View style={styles.permissionContent}>
            <Text style={styles.permissionTitle}>See your calendar events</Text>
            <Text style={styles.permissionSubtitle}>
              Sync meeting schedules to your dashboard
            </Text>
          </View>
        </View>

        {/* Legal Text */}
        <View style={styles.legalContainer}>
          <Text style={styles.legalText}>
            By clicking Allow, you authorize Briefly to use your data in accordance with their{' '}
            <Text style={styles.legalLink}>Terms of Service</Text>
            {' '}and{' '}
            <Text style={styles.legalLink}>Privacy Policy</Text>.
            {' '}You can revoke access at any time in your Google Account settings.
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            title="Cancel"
            onPress={handleCancel}
            variant="outline"
            style={styles.cancelButton}
          />
          <Button
            title="Allow Access"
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
            <Ionicons name="lock-closed" size={14} color={colors.textMuted} />
            <Text style={styles.footerText}>Secure connection</Text>
          </View>
          <View style={styles.footerLinks}>
            <Text style={styles.footerLink}>Help</Text>
            <Text style={styles.footerDot}>  ·  </Text>
            <Text style={styles.footerLink}>Privacy</Text>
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
