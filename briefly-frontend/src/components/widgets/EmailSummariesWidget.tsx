import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Email } from '../../types';
import { getExpandableListState } from '../../utils/expandableList';
import { useAppPalette } from '../../theme/useAppPalette';
import { translateExpandableAction, translateRelativeTimeText } from '../../utils/uiLabels';

interface EmailSummariesWidgetProps {
  emails: Email[];
}

export const EmailSummariesWidget: React.FC<EmailSummariesWidgetProps> = React.memo(({ emails }) => {
  const { isDark, palette } = useAppPalette();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const { visibleItems, actionText } = getExpandableListState(emails, expanded);

  useEffect(() => {
    if (emails.length <= 3 && expanded) {
      setExpanded(false);
    }
  }, [emails.length, expanded]);

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t('widgets.emailSummaries')}
        actionText={translateExpandableAction(t, actionText)}
        onAction={actionText ? () => setExpanded((prev) => !prev) : undefined}
      />
      {emails.length === 0 ? (
        <Card style={styles.emptyEmailCard}>
          <Text style={styles.emptyTitle}>{t('widgets.noUnreadEmails')}</Text>
          <Text style={styles.emptySubtitle}>{t('widgets.connectGmail')}</Text>
        </Card>
      ) : (
        visibleItems.map((email) => (
          <Card key={email.id} style={styles.emailCard}>
            <View style={styles.emailHeader}>
              <Text style={[styles.emailTitle, { color: palette.textPrimary }]}>{email.title}</Text>
              <View
                style={[
                  styles.emailTimeBadge,
                  { backgroundColor: isDark ? palette.surfaceAlt : colors.primaryLight },
                ]}
              >
                <Text style={styles.emailTimeText}>{translateRelativeTimeText(t, email.time)}</Text>
              </View>
            </View>
            <Text style={[styles.emailSender, { color: palette.textMuted }]}>{email.sender}</Text>
            <Text style={[styles.emailPreview, { color: palette.textSecondary }]} numberOfLines={2}>
              {email.preview}
            </Text>
          </Card>
        ))
      )}
    </View>
  );
});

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
