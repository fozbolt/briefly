import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  StatusBar,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, Input, Header } from '../../components/common';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  AuthServiceError,
  loginWithOAuth,
  registerWithEmail,
  resendVerificationEmail,
} from '../../services/authService';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type RegistrationScreenProps = NativeStackScreenProps<RootStackParamList, 'Registration'>;

export const RegistrationScreen: React.FC<RegistrationScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullNameError, setFullNameError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validateFullName = (value: string): boolean => {
    if (!value.trim()) {
      setFullNameError(t('auth.registration.fullNameRequired'));
      return false;
    }
    if (value.trim().length < 2) {
      setFullNameError(t('auth.registration.fullNameMinLength'));
      return false;
    }
    setFullNameError('');
    return true;
  };

  const validateEmail = (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!value.trim()) {
      setEmailError(t('auth.registration.emailRequired'));
      return false;
    }
    if (!emailRegex.test(value)) {
      setEmailError(t('auth.registration.emailInvalid'));
      return false;
    }
    setEmailError('');
    return true;
  };

  const validatePassword = (value: string): boolean => {
    if (!value) {
      setPasswordError(t('auth.registration.passwordRequired'));
      return false;
    }
    if (value.length < 8) {
      setPasswordError(t('auth.registration.passwordMinLength'));
      return false;
    }
    setPasswordError('');
    return true;
  };

  const handleSignUp = async () => {
    const isNameValid = validateFullName(fullName);
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);

    if (isNameValid && isEmailValid && isPasswordValid) {
      setIsLoading(true);
      try {
        await registerWithEmail({ fullName, email, password });
        navigation.navigate('NotificationSchedule', { context: 'setup' });
      } catch (error) {
        if (error instanceof AuthServiceError && error.code === 'ACCOUNT_EXISTS') {
          setEmailError(t('auth.registration.accountExists'));
          Alert.alert(t('auth.registration.accountExistsAlert'), t('auth.registration.accountExists'));
          navigation.navigate('EmailLogin');
        } else if (error instanceof AuthServiceError && error.code === 'EMAIL_NOT_VERIFIED') {
          const actions: Array<{
            text: string;
            onPress?: () => void;
            style?: 'cancel' | 'default' | 'destructive';
          }> = [
            {
              text: t('auth.registration.resendVerificationEmail'),
              onPress: () => {
                void (async () => {
                  try {
                    const resend = await resendVerificationEmail(email);
                    const followupActions: Array<{
                      text: string;
                      onPress?: () => void;
                    }> = [{ text: t('common.ok') }];
                    if (resend.devVerificationUrl) {
                      followupActions.unshift({
                        text: t('auth.registration.openDevLink'),
                        onPress: () => {
                          void Linking.openURL(resend.devVerificationUrl!);
                        },
                      });
                    }
                    Alert.alert(t('auth.registration.verificationSent'), resend.message, followupActions);
                  } catch {
                    Alert.alert(
                      t('auth.registration.resendFailed'),
                      t('auth.registration.resendError')
                    );
                  }
                })();
              },
            },
            { text: t('common.ok') },
          ];

          if (error.details?.devVerificationUrl) {
            actions.unshift({
              text: t('auth.registration.openDevLink'),
              onPress: () => {
                void Linking.openURL(error.details!.devVerificationUrl!);
              },
            });
          }

          Alert.alert(
            t('auth.registration.verifyEmailAlert'),
            error.message || t('auth.registration.verifyEmailMessage'),
            actions
          );
          navigation.navigate('EmailLogin');
        } else if (error instanceof AuthServiceError) {
          Alert.alert(
            t('auth.registration.registrationFailed'),
            error.message || t('auth.registration.registrationError')
          );
        } else {
          const message =
            error instanceof Error && error.message.trim().length > 0
              ? error.message
              : t('auth.registration.registrationError');
          Alert.alert(t('auth.registration.registrationFailed'), message);
        }
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleGoogleSignUp = async () => {
    setIsLoading(true);
    try {
      await loginWithOAuth('google');
      navigation.navigate('NotificationSchedule', { context: 'setup' });
    } catch (error) {
      const message =
        error instanceof AuthServiceError ? error.message : t('auth.registration.googleSignUpError');
      Alert.alert(t('auth.registration.googleSignUpFailed'), message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAppleSignUp = async () => {
    setIsLoading(true);
    try {
      await loginWithOAuth('apple');
      navigation.navigate('NotificationSchedule', { context: 'setup' });
    } catch (error) {
      const message =
        error instanceof AuthServiceError ? error.message : t('auth.registration.appleSignUpError');
      Alert.alert(t('auth.registration.appleSignUpFailed'), message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={palette.surface}
      />
      <Header
        title=""
        onBack={() => navigation.goBack()}
        showBack={true}
        centerTitle={false}
      />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Title Section */}
          <View style={styles.titleSection}>
            <Text style={[styles.title, { color: palette.textPrimary }]}>{t('auth.registration.createAccount')}</Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
              {t('auth.registration.subtitle')}
            </Text>
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
            <Input
              label={t('auth.registration.fullNameLabel')}
              placeholder={t('auth.registration.fullNamePlaceholder')}
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                if (fullNameError) validateFullName(text);
              }}
              error={fullNameError}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="next"
            />

            <Input
              label={t('auth.registration.emailLabel')}
              placeholder={t('auth.registration.emailPlaceholder')}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (emailError) validateEmail(text);
              }}
              error={emailError}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
            />

            <Input
              label={t('auth.registration.passwordLabel')}
              placeholder={t('auth.registration.passwordPlaceholder')}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (passwordError) validatePassword(text);
              }}
              error={passwordError}
              isPassword={true}
              autoCapitalize="none"
              returnKeyType="done"
            />

            {/* Sign Up Button */}
            <Button
              title={t('auth.registration.signUp')}
              onPress={handleSignUp}
              variant="primary"
              loading={isLoading}
              disabled={isLoading}
              style={styles.signUpButton}
            />
          </View>

          {/* Social Divider */}
          <View style={styles.dividerContainer}>
            <View style={[styles.dividerLine, { backgroundColor: palette.divider }]} />
            <Text style={[styles.dividerText, { color: palette.textMuted }]}>{t('auth.registration.orSignUpWith')}</Text>
            <View style={[styles.dividerLine, { backgroundColor: palette.divider }]} />
          </View>

          {/* Social Buttons */}
          <View style={styles.socialButtonsRow}>
            <TouchableOpacity
              style={[
                styles.socialIconButton,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              onPress={handleGoogleSignUp}
              activeOpacity={0.7}
            >
              <View style={styles.googleIconContainer}>
                <Text style={styles.googleG}>G</Text>
              </View>
              <Text style={[styles.socialIconText, { color: palette.textPrimary }]}>{t('auth.registration.google')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.socialIconButton,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
              onPress={handleAppleSignUp}
              activeOpacity={0.7}
            >
              <Ionicons name="logo-apple" size={22} color={palette.textPrimary} />
              <Text style={[styles.socialIconText, { color: palette.textPrimary }]}>{t('auth.registration.apple')}</Text>
            </TouchableOpacity>
          </View>

          {/* Terms */}
          <Text style={[styles.termsText, { color: palette.textMuted }]}>
            {t('auth.registration.termsAgreement')}
          </Text>

          {/* Sign In Link */}
          <View style={styles.signInContainer}>
            <Text style={[styles.signInText, { color: palette.textSecondary }]}>
              {t('auth.registration.alreadyHaveAccount')}{' '}
            </Text>
            <TouchableOpacity onPress={handleSignIn}>
              <Text style={styles.signInLink}>{t('auth.registration.signIn')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing['3xl'],
    paddingBottom: spacing['3xl'],
  },
  titleSection: {
    marginTop: spacing['2xl'],
    marginBottom: spacing['3xl'],
  },
  title: {
    ...typography.headingXL,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodyL,
    color: colors.textSecondary,
  },
  formSection: {
    width: '100%',
  },
  signUpButton: {
    marginTop: spacing.sm,
    borderRadius: borderRadius.full,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing['2xl'],
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.divider,
  },
  dividerText: {
    ...typography.bodyM,
    color: colors.textMuted,
    marginHorizontal: spacing.lg,
  },
  socialButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginBottom: spacing['2xl'],
  },
  socialIconButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    gap: spacing.sm,
    ...shadows.card,
  },
  socialIconText: {
    ...typography.buttonS,
    color: colors.textPrimary,
  },
  googleIconContainer: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    fontSize: 17,
    fontWeight: '700',
    color: '#4285F4',
  },
  termsText: {
    ...typography.bodyS,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.sm,
  },
  termsLink: {
    color: colors.primary,
    fontWeight: '500',
  },
  signInContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing['2xl'],
    paddingVertical: spacing.lg,
  },
  signInText: {
    ...typography.bodyM,
    color: colors.textSecondary,
  },
  signInLink: {
    ...typography.bodyM,
    color: colors.primary,
    fontWeight: '600',
  },
});

export default RegistrationScreen;
