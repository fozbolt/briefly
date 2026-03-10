import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { SocialPulse } from '../../types';

interface SocialPulseWidgetProps {
  socialPulse: SocialPulse;
  onToggleSave?: () => void;
  saved?: boolean;
}

export const SocialPulseWidget: React.FC<SocialPulseWidgetProps> = ({
  socialPulse,
  onToggleSave,
  saved = false,
}) => {
  return (
    <View style={styles.section}>
      <SectionHeader
        title="Social Pulse"
        actionText={onToggleSave ? (saved ? 'SAVED' : 'SAVE') : undefined}
        onAction={onToggleSave}
      />
      <Card style={styles.socialCard}>
        <View style={styles.socialIconRow}>
          <Ionicons name="logo-twitter" size={20} color="#1DA1F2" />
          <Text style={styles.socialPlatform}>Twitter / X</Text>
          <Text style={styles.socialTime}>{socialPulse.twitter.time}</Text>
        </View>
        <Text style={styles.socialQuote}>{socialPulse.twitter.text}</Text>
        <Text style={styles.socialAuthor}>{socialPulse.twitter.author}</Text>
      </Card>
      <Card style={styles.socialCard}>
        <View style={styles.socialIconRow}>
          <Ionicons name="logo-linkedin" size={20} color="#0A66C2" />
          <Text style={styles.socialPlatform}>LinkedIn</Text>
          <Text style={styles.socialTime}>{socialPulse.linkedin.time}</Text>
        </View>
        <Text style={styles.socialQuote}>{socialPulse.linkedin.text}</Text>
        <Text style={styles.socialAuthor}>{socialPulse.linkedin.author}</Text>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  socialCard: {
    marginBottom: spacing.sm,
  },
  socialIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  socialPlatform: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.textPrimary,
    marginLeft: spacing.sm,
    flex: 1,
  },
  socialTime: {
    ...typography.caption,
    color: colors.textMuted,
  },
  socialQuote: {
    ...typography.bodyM,
    color: colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  socialAuthor: {
    ...typography.bodyS,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
