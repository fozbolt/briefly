import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';

// Auth screens
import { LoginScreen } from '../screens/auth/LoginScreen';
import { EmailLoginScreen } from '../screens/auth/EmailLoginScreen';
import { RegistrationScreen } from '../screens/auth/RegistrationScreen';

// Onboarding screens
import { InterestsDiscoveryScreen } from '../screens/onboarding/InterestsDiscoveryScreen';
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

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="InterestsDiscovery"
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
