import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  Dimensions,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Button } from '../../components/common';
import { Ionicons } from '@expo/vector-icons';
import { loginWithOAuth } from '../../services/authService';
import { useTranslation } from 'react-i18next';

const { width, height } = Dimensions.get('window');

interface LoginScreenProps {
  navigation: any;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false);
  const [isLoadingApple, setIsLoadingApple] = useState(false);

  const handleContinueWithGoogle = async () => {
    setIsLoadingGoogle(true);
    try {
      await loginWithOAuth('google');
      navigation.navigate('MainTabs');
    } catch {
      Alert.alert('Sign-in failed', 'Google sign-in could not be completed.');
    } finally {
      setIsLoadingGoogle(false);
    }
  };

  const handleContinueWithApple = async () => {
    setIsLoadingApple(true);
    try {
      await loginWithOAuth('apple');
      navigation.navigate('MainTabs');
    } catch {
      Alert.alert('Sign-in failed', 'Apple sign-in could not be completed.');
    } finally {
      setIsLoadingApple(false);
    }
  };

  const handleContinueWithEmail = () => {
    navigation.navigate('EmailLogin');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        bounces={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero Image */}
        <View style={styles.imageContainer}>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=600&fit=crop',
            }}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.imageOverlay} />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <Text style={styles.brandTitle}>Briefly</Text>
          <Text style={styles.subtitle}>
            The age of using 5 apps is over. All that's important to you in one
            place, scrollable in 1 minute.
          </Text>

          {/* Social Buttons */}
          <View style={styles.buttonsContainer}>
            <Button
              title="Continue with Google"
              onPress={handleContinueWithGoogle}
              variant="social"
              loading={isLoadingGoogle}
              disabled={isLoadingGoogle}
              icon={
                <View style={styles.googleIconContainer}>
                  <Text style={styles.googleG}>G</Text>
                </View>
              }
              style={styles.socialButton}
            />

            <Button
              title="Continue with Apple"
              onPress={handleContinueWithApple}
              variant="social"
              loading={isLoadingApple}
              disabled={isLoadingApple}
              icon={
                <Ionicons name="logo-apple" size={20} color={colors.black} />
              }
              style={styles.socialButton}
            />

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Email Button */}
            <Button
              title="Continue with Email"
              onPress={handleContinueWithEmail}
              variant="primary"
              icon={
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={colors.white}
                />
              }
              style={styles.emailButton}
            />
          </View>

          {/* Footer */}
          <Text style={styles.footer}>
            By continuing, you agree to our{' '}
            <Text style={styles.footerLink}>Terms of Service</Text> and{' '}
            <Text style={styles.footerLink}>Privacy Policy</Text>
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollContent: {
    flexGrow: 1,
    minHeight: height,
    paddingBottom: spacing.md,
  },
  imageContainer: {
    width: width,
    height: Math.min(height * 0.22, 190),
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing['3xl'],
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandTitle: {
    ...typography.headingXL,
    fontSize: 34,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodyL,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 24,
    paddingHorizontal: spacing.sm,
  },
  buttonsContainer: {
    width: '100%',
    maxWidth: 420,
    gap: spacing.md,
  },
  socialButton: {
    borderRadius: borderRadius.full,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.xs,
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
  emailButton: {
    borderRadius: borderRadius.full,
  },
  googleIconContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4285F4',
  },
  footer: {
    ...typography.bodyS,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 18,
    paddingHorizontal: spacing.lg,
  },
  footerLink: {
    color: colors.primary,
    fontWeight: '500',
  },
});

export default LoginScreen;
