import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  StatusBar,
  Alert,
  Linking,
} from 'react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, Input, Header } from '../../components/common';
import { Ionicons } from '@expo/vector-icons';
import {
  AuthServiceError,
  loginWithOAuth,
  registerWithEmail,
  resendVerificationEmail,
} from '../../services/authService';

interface RegistrationScreenProps {
  navigation: any;
}

export const RegistrationScreen: React.FC<RegistrationScreenProps> = ({
  navigation,
}) => {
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
      setFullNameError('Full name is required');
      return false;
    }
    if (value.trim().length < 2) {
      setFullNameError('Name must be at least 2 characters');
      return false;
    }
    setFullNameError('');
    return true;
  };

  const validateEmail = (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!value.trim()) {
      setEmailError('Email is required');
      return false;
    }
    if (!emailRegex.test(value)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const validatePassword = (value: string): boolean => {
    if (!value) {
      setPasswordError('Password is required');
      return false;
    }
    if (value.length < 8) {
      setPasswordError('Password must be at least 8 characters');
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
          setEmailError('Account already exists, please login.');
          Alert.alert('Account exists', 'Account already exists, please login.');
          navigation.navigate('EmailLogin');
        } else if (error instanceof AuthServiceError && error.code === 'EMAIL_NOT_VERIFIED') {
          const actions: Array<{
            text: string;
            onPress?: () => void;
            style?: 'cancel' | 'default' | 'destructive';
          }> = [
            {
              text: 'Resend',
              onPress: () => {
                void (async () => {
                  try {
                    const resend = await resendVerificationEmail(email);
                    const followupActions: Array<{
                      text: string;
                      onPress?: () => void;
                    }> = [{ text: 'OK' }];
                    if (resend.devVerificationUrl) {
                      followupActions.unshift({
                        text: 'Open Dev Link',
                        onPress: () => {
                          void Linking.openURL(resend.devVerificationUrl!);
                        },
                      });
                    }
                    Alert.alert('Verification sent', resend.message, followupActions);
                  } catch {
                    Alert.alert(
                      'Resend failed',
                      'Unable to resend verification email right now.'
                    );
                  }
                })();
              },
            },
            { text: 'OK' },
          ];

          if (error.details?.devVerificationUrl) {
            actions.unshift({
              text: 'Open Dev Link',
              onPress: () => {
                void Linking.openURL(error.details!.devVerificationUrl!);
              },
            });
          }

          Alert.alert(
            'Verify your email',
            error.message || 'Check your inbox and verify before logging in.',
            actions
          );
          navigation.navigate('EmailLogin');
        } else if (error instanceof AuthServiceError) {
          Alert.alert('Registration failed', error.message || 'Unable to complete sign-up right now.');
        } else {
          const message =
            error instanceof Error && error.message.trim().length > 0
              ? error.message
              : 'Unable to complete sign-up right now.';
          Alert.alert('Registration failed', message);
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
    } catch {
      Alert.alert('Google sign-up failed', 'Unable to continue with Google.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAppleSignUp = async () => {
    setIsLoading(true);
    try {
      await loginWithOAuth('apple');
      navigation.navigate('NotificationSchedule', { context: 'setup' });
    } catch {
      Alert.alert('Apple sign-up failed', 'Unable to continue with Apple.');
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
            <Text style={[styles.title, { color: palette.textPrimary }]}>Create Account</Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
              Join Briefly to start summarizing your world.
            </Text>
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
            <Input
              label="Full Name"
              placeholder="Enter your full name"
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
              label="Email"
              placeholder="Enter your email"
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
              label="Password"
              placeholder="Create a password"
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
              title="Sign Up"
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
            <Text style={[styles.dividerText, { color: palette.textMuted }]}>Or sign up with</Text>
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
              <Text style={[styles.socialIconText, { color: palette.textPrimary }]}>Google</Text>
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
              <Text style={[styles.socialIconText, { color: palette.textPrimary }]}>Apple</Text>
            </TouchableOpacity>
          </View>

          {/* Terms */}
          <Text style={[styles.termsText, { color: palette.textMuted }]}>
            By signing up, you agree to Briefly's{' '}
            <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>.
          </Text>

          {/* Sign In Link */}
          <View style={styles.signInContainer}>
            <Text style={[styles.signInText, { color: palette.textSecondary }]}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={handleSignIn}>
              <Text style={styles.signInLink}>Sign In</Text>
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
