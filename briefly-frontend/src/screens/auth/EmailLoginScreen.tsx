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
import { CommonActions } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, Input, Header } from '../../components/common';
import {
  AuthServiceError,
  loginWithEmail,
  requestPasswordReset,
  resendVerificationEmail,
} from '../../services/authService';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type EmailLoginScreenProps = NativeStackScreenProps<RootStackParamList, 'EmailLogin'>;

export const EmailLoginScreen: React.FC<EmailLoginScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!value.trim()) {
      setEmailError(t('auth.emailLogin.emailRequired'));
      return false;
    }
    if (!emailRegex.test(value)) {
      setEmailError(t('auth.emailLogin.emailInvalid'));
      return false;
    }
    setEmailError('');
    return true;
  };

  const validatePassword = (value: string): boolean => {
    if (!value) {
      setPasswordError(t('auth.emailLogin.passwordRequired'));
      return false;
    }
    if (value.length < 8) {
      setPasswordError(t('auth.emailLogin.passwordMinLength'));
      return false;
    }
    setPasswordError('');
    return true;
  };

  const resetToMainTabs = () => {
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      })
    );
  };

  const handleSignIn = async () => {
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);

    if (isEmailValid && isPasswordValid) {
      setIsLoading(true);
      try {
        await loginWithEmail({ email, password });
        resetToMainTabs();
      } catch (error) {
        if (error instanceof AuthServiceError) {
          if (error.code === 'ACCOUNT_NOT_FOUND') {
            setEmailError(t('auth.emailLogin.accountNotFound'));
            return;
          }
          if (error.code === 'INVALID_CREDENTIALS') {
            setPasswordError(t('auth.emailLogin.invalidPassword'));
            return;
          }
          if (error.code === 'EMAIL_NOT_VERIFIED') {
            const actions: Array<{
              text: string;
              onPress?: () => void;
              style?: 'cancel' | 'default' | 'destructive';
            }> = [
              {
                text: t('auth.emailLogin.resendVerificationEmail'),
                onPress: () => {
                  void (async () => {
                    try {
                      const resend = await resendVerificationEmail(email);
                      const followupActions: Array<{ text: string; onPress?: () => void }> = [
                        { text: t('common.ok') },
                      ];
                      if (resend.devVerificationUrl) {
                        followupActions.unshift({
                          text: t('auth.emailLogin.openDevLink'),
                          onPress: () => {
                            void Linking.openURL(resend.devVerificationUrl!);
                          },
                        });
                      }
                      Alert.alert(t('auth.emailLogin.verificationSent'), resend.message, followupActions);
                    } catch {
                      Alert.alert(
                        t('auth.emailLogin.resendFailed'),
                        t('auth.emailLogin.resendError')
                      );
                    }
                  })();
                },
              },
              { text: t('common.ok') },
            ];

            if (error.details?.devVerificationUrl) {
              actions.unshift({
                text: t('auth.emailLogin.openDevLink'),
                onPress: () => {
                  void Linking.openURL(error.details!.devVerificationUrl!);
                },
              });
            }

            Alert.alert(
              t('auth.emailLogin.emailNotVerified'),
              error.message || t('auth.emailLogin.verifyEmailMessage'),
              actions
            );
            return;
          }
        }
        Alert.alert(t('auth.emailLogin.signInFailed'), t('auth.emailLogin.signInError'));
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleForgotPassword = async () => {
    const isEmailValid = validateEmail(email);
    if (!isEmailValid) {
      return;
    }

    try {
      const response = await requestPasswordReset(email);
      const actions: Array<{ text: string; onPress?: () => void }> = [{ text: t('common.ok') }];
      if (response.devResetUrl) {
        actions.unshift({
          text: t('auth.emailLogin.openDevLink'),
          onPress: () => {
            void Linking.openURL(response.devResetUrl!);
          },
        });
      }
      Alert.alert(t('auth.emailLogin.resetPassword'), response.message, actions);
    } catch (error) {
      Alert.alert(
        t('auth.emailLogin.resetPassword'),
        error instanceof Error ? error.message : t('auth.emailLogin.resetPasswordMessage')
      );
    }
  };

  const handleSignUp = () => {
    navigation.navigate('Registration');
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
            <Text style={[styles.title, { color: palette.textPrimary }]}>{t('auth.emailLogin.welcomeBack')}</Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
              {t('auth.emailLogin.signInSubtitle')}
            </Text>
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
            <Input
              label={t('auth.emailLogin.emailLabel')}
              placeholder={t('auth.emailLogin.emailPlaceholder')}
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
              label={t('auth.emailLogin.passwordLabel')}
              placeholder={t('auth.emailLogin.passwordPlaceholder')}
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

            {/* Forgot Password */}
            <TouchableOpacity
              onPress={handleForgotPassword}
              style={styles.forgotPasswordContainer}
            >
              <Text style={styles.forgotPasswordText}>{t('auth.emailLogin.forgotPassword')}</Text>
            </TouchableOpacity>

            {/* Sign In Button */}
            <Button
              title={t('auth.emailLogin.signIn')}
              onPress={handleSignIn}
              variant="primary"
              loading={isLoading}
              disabled={isLoading}
              style={styles.signInButton}
            />
          </View>

          {/* Sign Up Link */}
          <View style={styles.signUpContainer}>
            <Text style={[styles.signUpText, { color: palette.textSecondary }]}>
              {t('auth.emailLogin.dontHaveAccount')}{' '}
            </Text>
            <TouchableOpacity onPress={handleSignUp}>
              <Text style={styles.signUpLink}>{t('auth.emailLogin.signUp')}</Text>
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
  },
  titleSection: {
    marginTop: spacing['3xl'],
    marginBottom: spacing['4xl'],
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
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginTop: -spacing.sm,
    marginBottom: spacing['2xl'],
  },
  forgotPasswordText: {
    ...typography.bodyM,
    color: colors.primary,
    fontWeight: '600',
  },
  signInButton: {
    marginTop: spacing.sm,
    borderRadius: borderRadius.full,
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 'auto',
    paddingVertical: spacing['3xl'],
  },
  signUpText: {
    ...typography.bodyM,
    color: colors.textSecondary,
  },
  signUpLink: {
    ...typography.bodyM,
    color: colors.primary,
    fontWeight: '600',
  },
});

export default EmailLoginScreen;
