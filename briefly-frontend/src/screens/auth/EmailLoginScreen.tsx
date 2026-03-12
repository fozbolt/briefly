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
import { CommonActions } from '@react-navigation/native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, Input, Header } from '../../components/common';
import {
  AuthServiceError,
  loginWithEmail,
  resendVerificationEmail,
} from '../../services/authService';

interface EmailLoginScreenProps {
  navigation: any;
}

export const EmailLoginScreen: React.FC<EmailLoginScreenProps> = ({
  navigation,
}) => {
  const { isDark, palette } = useAppPalette();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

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
            setEmailError('Account does not exist. Please sign up first.');
            return;
          }
          if (error.code === 'INVALID_CREDENTIALS') {
            setPasswordError('Invalid password. Please try again.');
            return;
          }
          if (error.code === 'EMAIL_NOT_VERIFIED') {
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
                      const followupActions: Array<{ text: string; onPress?: () => void }> = [
                        { text: 'OK' },
                      ];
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
              'Email not verified',
              error.message || 'Please verify your email before login.',
              actions
            );
            return;
          }
        }
        Alert.alert('Sign-in failed', 'Unable to sign in with email right now.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleForgotPassword = () => {
    Alert.alert('Reset Password', 'Forgot-password flow is prepared for backend integration.');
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
            <Text style={[styles.title, { color: palette.textPrimary }]}>Welcome Back</Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
              Sign in to your account
            </Text>
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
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
              placeholder="Enter your password"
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
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Sign In Button */}
            <Button
              title="Sign In"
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
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity onPress={handleSignUp}>
              <Text style={styles.signUpLink}>Sign Up</Text>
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
