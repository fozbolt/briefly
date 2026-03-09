import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { colors, typography, spacing } from '../../theme';
import { HomeTopBar, GreetingSection, DigestTabBar } from '../../components/home';
import {
  DailyPulseWidget,
  MorningBriefingWidget,
  UpcomingTasksWidget,
  EmailSummariesWidget,
  ThreeThingsWidget,
  FinanceWidget,
  KnowledgeLearningWidget,
  CareerProductivityWidget,
  SocialPulseWidget,
  RecommendationsWidget,
} from '../../components/widgets';
import {
  mockUser,
  mockWeather,
  mockTasks,
  mockEmails,
  mockThreeThings,
  mockPortfolio,
  mockBook,
  mockCareerTip,
  mockSocialPulse,
  mockRecommendations,
  mockDigestTabs,
} from '../../data/mockData';

interface HomeScreenProps {
  navigation: any;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const [selectedTab, setSelectedTab] = useState('Digest');

  return (
    <SafeAreaView style={styles.safeArea}>
      <HomeTopBar
        onNotifications={() => {}}
        onSettings={() => navigation?.navigate?.('Settings')}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <GreetingSection userName={mockUser.name} />

        <DigestTabBar
          tabs={mockDigestTabs}
          selectedTab={selectedTab}
          onTabSelect={setSelectedTab}
        />

        <DailyPulseWidget weather={mockWeather} />
        <MorningBriefingWidget />
        <UpcomingTasksWidget tasks={mockTasks} onViewAll={() => {}} />
        <EmailSummariesWidget emails={mockEmails} />
        <ThreeThingsWidget items={mockThreeThings} />
        <FinanceWidget portfolio={mockPortfolio} />
        <KnowledgeLearningWidget book={mockBook} />
        <CareerProductivityWidget tip={mockCareerTip} />
        <SocialPulseWidget socialPulse={mockSocialPulse} />
        <RecommendationsWidget recommendations={mockRecommendations} />

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Updates every Wednesday just for you
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing['5xl'],
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing['3xl'],
    alignItems: 'center',
  },
  footerText: {
    ...typography.bodyS,
    color: colors.textMuted,
  },
});

export default HomeScreen;
