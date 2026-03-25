export type RootStackParamList = {
  // Auth
  Login: undefined;
  EmailLogin: undefined;
  Registration: undefined;

  // Onboarding (pre-registration)
  InterestsDiscovery: { source?: 'settings' | 'onboarding' } | undefined;
  QuotesFactsSetup: undefined;
  Integrations: { source?: 'settings' | 'onboarding' } | undefined;
  MarketPortfolio: { source?: 'settings' | 'onboarding' } | undefined;
  PersonalizeGrowth: undefined;

  // Post-registration setup
  NotificationSchedule: { context?: 'setup' | 'app' } | undefined;
  FeedPreferences: { source?: 'settings' | 'setup' } | undefined;
  UtilitySocial: undefined;
  SetupComplete: undefined;

  // Main app
  MainTabs: undefined;
  Settings: { openCommuteRoute?: boolean } | undefined;
};

export type MainTabParamList = {
  Insights: undefined;
  Saved: undefined;
  Home: undefined;
  Listen: undefined;
  Bri: undefined;
};

export type OnboardingStackParamList = {
  InterestsDiscovery: { source?: 'settings' | 'onboarding' } | undefined;
  QuotesFactsSetup: undefined;
  MarketPortfolio: { source?: 'settings' | 'onboarding' } | undefined;
  PersonalizeGrowth: undefined;
  Integrations: { source?: 'settings' | 'onboarding' } | undefined;
  Registration: undefined;
};

export type SetupStackParamList = {
  NotificationSchedule: { context?: 'setup' | 'app' } | undefined;
  FeedPreferences: { source?: 'settings' | 'setup' } | undefined;
  UtilitySocial: undefined;
  SetupComplete: undefined;
};
