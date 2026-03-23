import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing } from '../../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

const DARK_BG = '#0F172A';

type LoginScreenProps = NativeStackScreenProps<RootStackParamList, 'Login'>;

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const { width, height } = useWindowDimensions();
  const { t, i18n } = useTranslation();
  const isCroatian = i18n.language?.toLowerCase().startsWith('hr');

  const handleCreateAccount = () => {
    navigation.navigate('InterestsDiscovery', { source: 'onboarding' });
  };

  const handleSignIn = () => {
    navigation.navigate('EmailLogin');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ── Top: Gradient hero (55%) ── */}
      <View style={[styles.heroContainer, { height: height * 0.55 }]}>
        <LinearGradient
          colors={['#2563EB', '#7C3AED', '#EC4899']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Dot pattern overlay */}
        <View style={styles.dotsOverlay}>
          {Array.from({ length: 30 }).map((_, row) => (
            <View key={row} style={styles.dotRow}>
              {Array.from({ length: 18 }).map((_, col) => (
                <View key={col} style={styles.dot} />
              ))}
            </View>
          ))}
        </View>

        {/* Diagonal cut — triangle wedge at the bottom */}
        <View
          style={[
            styles.diagonalWedge,
            {
              borderRightWidth: width,
              borderBottomWidth: 60,
            },
          ]}
        />

        {/* Branding — left-aligned, sitting above the diagonal */}
        <View style={styles.heroContent}>
          <Text style={styles.heroTitle}>Briefly</Text>
          <Text style={styles.heroSubtitle}>Your morning. Summarized.</Text>
        </View>
      </View>

      {/* ── Bottom: Dark section with buttons ── */}
      <View style={styles.bottomSection}>
        <View style={styles.buttonsContainer}>
          {/* Create an account — bright blue CTA */}
          <TouchableOpacity
            style={styles.btnCreate}
            onPress={handleCreateAccount}
            activeOpacity={0.8}
          >
            <Ionicons name="person-add-outline" size={20} color="#fff" />
            <Text style={styles.btnCreateText}>{t('auth.login.createAccount')}</Text>
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>{t('auth.login.or')}</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Continue with Email — glass/outline style */}
          <TouchableOpacity
            style={styles.btnEmail}
            onPress={handleSignIn}
            activeOpacity={0.8}
          >
            <Ionicons name="mail-outline" size={20} color="#fff" />
            <Text style={styles.btnEmailText}>{t('auth.login.continueWithEmail')}</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          {isCroatian ? 'Nastavkom se slažete s našim ' : 'By continuing, you agree to our '}
          <Text style={styles.footerLink}>{t('settings.termsOfService')}</Text>
          {isCroatian ? ' i ' : ' and '}
          <Text style={styles.footerLink}>{t('settings.privacyPolicy')}</Text>
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK_BG,
  },

  /* ── Hero ── */
  heroContainer: {
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  dotsOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.13,
    paddingTop: 20,
    gap: 14,
  },
  dotRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#fff',
  },
  diagonalWedge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 0,
    height: 0,
    borderRightColor: 'transparent',
    borderBottomColor: DARK_BG,
    borderStyle: 'solid',
    borderRightWidth: 0, // overridden inline
    borderBottomWidth: 0, // overridden inline
  },
  heroContent: {
    paddingHorizontal: spacing['3xl'],
    paddingBottom: 80,
    zIndex: 2,
  },
  heroTitle: {
    fontSize: 44,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  heroSubtitle: {
    fontSize: 18,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.85)',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  /* ── Bottom ── */
  bottomSection: {
    flex: 1,
    backgroundColor: DARK_BG,
    paddingHorizontal: spacing['3xl'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonsContainer: {
    width: '100%',
    maxWidth: 420,
    gap: 12,
  },

  /* Create account — filled blue */
  btnCreate: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#3B82F6',
  },
  btnCreateText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  /* Email — glass / semi-transparent */
  btnEmail: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  btnEmailText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },

  /* Divider */
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  dividerText: {
    ...typography.bodyM,
    color: 'rgba(255,255,255,0.4)',
    marginHorizontal: spacing.lg,
  },

  /* Footer */
  footer: {
    ...typography.bodyS,
    color: 'rgba(255,255,255,0.35)',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
  footerLink: {
    color: '#93C5FD',
    fontWeight: '500',
  },
});

export default LoginScreen;
