import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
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
import { GoogleOAuthScreen } from '../screens/setup/GoogleOAuthScreen';
import { SetupCompleteScreen } from '../screens/setup/SetupCompleteScreen';

// Main app
import { MainTabNavigator } from './MainTabNavigator';
import { SettingsScreen } from '../screens/main/SettingsScreen';
import { resolveStartupRoute, type StartupRoute } from './startupRoute';

const Stack = createNativeStackNavigator<RootStackParamList>();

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
        <Stack.Screen
          name="GoogleOAuth"
          component={GoogleOAuthScreen}
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen name="SetupComplete" component={SetupCompleteScreen} />

        {/* Main App */}
        <Stack.Screen
          name="MainTabs"
          component={MainTabNavigator}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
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
