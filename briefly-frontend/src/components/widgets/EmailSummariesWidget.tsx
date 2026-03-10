import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Email } from '../../types';

interface EmailSummariesWidgetProps {
  emails: Email[];
  onToggleSave?: () => void;
  saved?: boolean;
}

export const EmailSummariesWidget: React.FC<EmailSummariesWidgetProps> = ({
  emails,
  onToggleSave,
  saved = false,
}) => {
  return (
    <View style={styles.section}>
      <SectionHeader
        title="Smart Email Summaries"
        actionText={onToggleSave ? (saved ? 'SAVED' : 'SAVE') : undefined}
        onAction={onToggleSave}
      />
      {emails.length === 0 ? (
        <Card style={styles.emptyEmailCard}>
          <Text style={styles.emptyTitle}>No unread emails</Text>
          <Text style={styles.emptySubtitle}>
            Connect Gmail or Outlook in Integrations to load inbox summaries.
          </Text>
        </Card>
      ) : (
        emails.map((email) => (
          <Card key={email.id} style={styles.emailCard}>
            <View style={styles.emailHeader}>
              <Text style={styles.emailTitle}>{email.title}</Text>
              <View style={styles.emailTimeBadge}>
                <Text style={styles.emailTimeText}>{email.time}</Text>
              </View>
            </View>
            <Text style={styles.emailSender}>{email.sender}</Text>
            <Text style={styles.emailPreview} numberOfLines={2}>
              {email.preview}
            </Text>
          </Card>
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  emailCard: {
    marginBottom: spacing.sm,
  },
  emptyEmailCard: {
    marginBottom: spacing.sm,
    backgroundColor: colors.backgroundAlt,
  },
  emptyTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  emailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  emailTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
    marginRight: spacing.sm,
  },
  emailTimeBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  emailTimeText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.primary,
  },
  emailSender: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  emailPreview: {
    ...typography.bodyM,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
