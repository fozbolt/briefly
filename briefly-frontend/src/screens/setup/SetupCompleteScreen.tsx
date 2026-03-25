import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button } from '../../components/common';
import { CommonActions } from '@react-navigation/native';
import { getCurrentUserProfile, getPreferredDisplayName } from '../../services/authService';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type SetupCompleteScreenProps = NativeStackScreenProps<RootStackParamList, 'SetupComplete'>;

export const SetupCompleteScreen: React.FC<SetupCompleteScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const [displayName, setDisplayName] = useState('there');

  React.useEffect(() => {
    let mounted = true;
    const loadUser = async () => {
      try {
        const user = await getCurrentUserProfile();
        if (mounted) {
          setDisplayName(getPreferredDisplayName(user));
        }
      } catch {
        // Keep default display name on error
      }
    };
    loadUser();
    return () => {
      mounted = false;
    };
  }, []);

  const handleGoToDashboard = () => {
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      })
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <View style={styles.container}>
        {/* Checkmark Icon */}
        <View style={styles.checkmarkCircle}>
          <Ionicons name="checkmark" size={28} color={colors.white} />
        </View>

        {/* Label */}
        <Text style={[styles.label, { color: palette.textSecondary }]}>{t('setup.complete.label')}</Text>

        {/* Celebration Image Area */}
        <View
          style={[
            styles.celebrationContainer,
            { backgroundColor: isDark ? palette.surfaceAlt : '#E3F2FD' },
          ]}
        >
          {/* Decorative circles */}
          <View style={[styles.decorCircle, styles.decorCircle1]} />
          <View style={[styles.decorCircle, styles.decorCircle2]} />
          <View style={[styles.decorCircle, styles.decorCircle3]} />
          <View style={[styles.decorCircle, styles.decorCircle4]} />
          <View style={[styles.decorCircle, styles.decorCircle5]} />

          {/* Center sparkle */}
          <Ionicons name="sparkles" size={48} color={colors.primary} />
        </View>

        {/* Heading */}
        <Text style={[styles.heading, { color: palette.textPrimary }]}>
          {t('setup.complete.heading', { displayName })}
        </Text>

        {/* Subtitle */}
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {t('setup.complete.subtitle')}
        </Text>

        {/* Dashboard Button */}
        <Button
          title={t('setup.complete.goToDashboard')}
          onPress={handleGoToDashboard}
          variant="outline"
          style={styles.dashboardButton}
        />

        {/* Notifications Note */}
        <Text style={[styles.notificationText, { color: palette.textSecondary }]}>
          {`🔔  ${t('setup.complete.notificationsEnabled')}`}
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['2xl'],
  },
  checkmarkCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  label: {
    ...typography.bodyM,
    color: colors.textSecondary,
    marginBottom: spacing['2xl'],
  },
  celebrationContainer: {
    width: '100%',
    height: 250,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2xl'],
    position: 'relative',
    backgroundColor: '#E3F2FD',
  },
  decorCircle: {
    position: 'absolute',
    borderRadius: 9999,
  },
  decorCircle1: {
    width: 120,
    height: 120,
    backgroundColor: '#B3E5FC',
    top: 20,
    left: -20,
    opacity: 0.7,
  },
  decorCircle2: {
    width: 80,
    height: 80,
    backgroundColor: '#81D4FA',
    top: 40,
    right: 30,
    opacity: 0.6,
  },
  decorCircle3: {
    width: 60,
    height: 60,
    backgroundColor: '#4FC3F7',
    bottom: 30,
    left: 50,
    opacity: 0.5,
  },
  decorCircle4: {
    width: 100,
    height: 100,
    backgroundColor: '#B3E5FC',
    bottom: 10,
    right: -10,
    opacity: 0.6,
  },
  decorCircle5: {
    width: 40,
    height: 40,
    backgroundColor: '#29B6F6',
    top: 80,
    left: 100,
    opacity: 0.4,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 36,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    ...typography.bodyL,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing['3xl'],
    lineHeight: 24,
  },
  dashboardButton: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    width: '100%',
    marginBottom: spacing['2xl'],
  },
  notificationText: {
    ...typography.bodyS,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default SetupCompleteScreen;
