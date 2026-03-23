import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { CommonActions, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { colors } from '../theme';

// Auth screens
import { LoginScreen } from '../screens/auth/LoginScreen';
import { EmailLoginScreen } from '../screens/auth/EmailLoginScreen';
import { RegistrationScreen } from '../screens/auth/RegistrationScreen';

// Onboarding screens
import { InterestsDiscoveryScreen } from '../screens/onboarding/InterestsDiscoveryScreen';
import { QuotesFactsSetupScreen } from '../screens/onboarding/QuotesFactsSetupScreen';
import { IntegrationsScreen } from '../screens/onboarding/IntegrationsScreen';
import { MarketPortfolioScreen } from '../screens/onboarding/MarketPortfolioScreen';
import { PersonalizeGrowthScreen } from '../screens/onboarding/PersonalizeGrowthScreen';

// Post-registration setup screens
import { NotificationScheduleScreen } from '../screens/setup/NotificationScheduleScreen';
import { FeedPreferencesScreen } from '../screens/setup/FeedPreferencesScreen';
import { UtilitySocialScreen } from '../screens/setup/UtilitySocialScreen';
import { SetupCompleteScreen } from '../screens/setup/SetupCompleteScreen';

// Main app
import { MainTabNavigator } from './MainTabNavigator';
import { SettingsScreen } from '../screens/main/SettingsScreen';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { resolveStartupRoute } from './startupRoute';
import type { StartupRoute } from './startupRoute';
import { getCurrentUserProfile } from '../services/authService';

const Stack = createNativeStackNavigator<RootStackParamList>();

import type { NativeStackScreenProps } from '@react-navigation/native-stack';

const ProtectedMainTabs: React.FC<NativeStackScreenProps<RootStackParamList, 'MainTabs'>> = ({ navigation }) => {
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    const validateSession = async () => {
      const session = await getCurrentUserProfile().catch(() => null);
      if (!mounted) {
        return;
      }
      if (!session) {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'InterestsDiscovery' }],
          })
        );
        return;
      }
      setAuthorized(true);
    };

    void validateSession();
    const unsubscribe = navigation?.addListener?.('focus', validateSession);
    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, [navigation]);

  if (!authorized) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return <MainTabNavigator />;
};

export const AppNavigator = () => {
  const [startupRoute, setStartupRoute] = useState<StartupRoute | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadStartupRoute = async () => {
      const route = await resolveStartupRoute();
      if (mounted) {
        setStartupRoute(route);
      }
    };
    loadStartupRoute();
    return () => {
      mounted = false;
    };
  }, []);

  if (!startupRoute) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <ErrorBoundary>
      <Stack.Navigator
        initialRouteName={startupRoute}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {/* Auth */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="EmailLogin" component={EmailLoginScreen} />
        <Stack.Screen name="Registration" component={RegistrationScreen} />

        {/* Onboarding (pre-registration) */}
        <Stack.Screen name="InterestsDiscovery" component={InterestsDiscoveryScreen} />
        <Stack.Screen name="QuotesFactsSetup" component={QuotesFactsSetupScreen} />
        <Stack.Screen name="MarketPortfolio" component={MarketPortfolioScreen} />
        <Stack.Screen name="PersonalizeGrowth" component={PersonalizeGrowthScreen} />
        <Stack.Screen name="Integrations" component={IntegrationsScreen} />

        {/* Post-registration setup */}
        <Stack.Screen name="NotificationSchedule" component={NotificationScheduleScreen} />
        <Stack.Screen name="FeedPreferences" component={FeedPreferencesScreen} />
        <Stack.Screen name="UtilitySocial" component={UtilitySocialScreen} />
        <Stack.Screen name="SetupComplete" component={SetupCompleteScreen} />

        {/* Main App */}
        <Stack.Screen
          name="MainTabs"
          component={ProtectedMainTabs}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
      </ErrorBoundary>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
