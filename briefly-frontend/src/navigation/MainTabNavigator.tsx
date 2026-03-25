import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { colors, shadows } from '../theme';
import { useAppPalette } from '../theme/useAppPalette';
import { MainTabParamList } from './types';

// Lazy imports - screens will be created by agents
import { HomeScreen } from '../screens/main/HomeScreen';
import { InsightsScreen } from '../screens/main/InsightsScreen';
import { SavedScreen } from '../screens/main/SavedScreen';
import { ListenScreen } from '../screens/main/ListenScreen';
import { BriChatScreen } from '../screens/main/BriChatScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

const HomeTabIcon = ({ focused }: { focused: boolean }) => (
  <View style={[styles.homeIconContainer, focused && styles.homeIconActive]}>
    <Ionicons
      name="home"
      size={24}
      color={focused ? colors.white : colors.tabInactive}
    />
  </View>
);

export const MainTabNavigator = () => {
  const { t } = useTranslation();
  const { palette } = useAppPalette();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'ios' ? 10 : 8);
  const tabBarHeight = Platform.OS === 'ios' ? 74 + bottomInset : 68 + bottomInset;

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: palette.surface,
            height: tabBarHeight,
            paddingBottom: bottomInset,
            paddingTop: Platform.OS === 'ios' ? 10 : 8,
            borderTopColor: palette.divider,
          },
        ],
        tabBarItemStyle: styles.tabItem,
        tabBarLabelStyle: styles.tabLabel,
        tabBarBackground: () => (
          <View
            style={[
              StyleSheet.absoluteFillObject,
              { backgroundColor: palette.surface, borderTopColor: palette.divider, borderTopWidth: 1 },
            ]}
          />
        ),
        sceneStyle: {
          backgroundColor: palette.background,
        },
      }}
    >
      <Tab.Screen
        name="Insights"
        component={InsightsScreen}
        options={{
          tabBarLabel: t('nav.insights'),
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'trending-up' : 'trending-up-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Saved"
        component={SavedScreen}
        options={{
          tabBarLabel: t('nav.saved'),
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'bookmark' : 'bookmark-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => <HomeTabIcon focused={focused} />,
          tabBarLabel: t('nav.home'),
        }}
      />
      <Tab.Screen
        name="Listen"
        component={ListenScreen}
        options={{
          tabBarLabel: t('nav.listen'),
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'headset' : 'headset-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Bri"
        component={BriChatScreen}
        options={{
          tabBarIcon: ({ focused, color }) => (
            <Ionicons
              name={focused ? 'sparkles' : 'sparkles-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    ...shadows.bottomTab,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: Platform.OS === 'ios' ? 0 : 1,
  },
  homeIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -10,
  },
  homeIconActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
});
