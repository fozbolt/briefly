import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '../../theme';

interface GreetingSectionProps {
  userName: string;
}

const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

const getFormattedDate = (): string => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const now = new Date();
  return `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}`;
};

export const GreetingSection: React.FC<GreetingSectionProps> = ({ userName }) => {
  return (
    <View style={styles.greetingSection}>
      <Text style={styles.greetingText}>
        {getGreeting()}, {userName}
      </Text>
      <Text style={styles.dateText}>{getFormattedDate()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  greetingSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  greetingText: {
    ...typography.headingL,
    color: colors.textPrimary,
  },
  dateText: {
    ...typography.bodyM,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
});
