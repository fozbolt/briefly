import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { UnreadMessage } from '../../types';

interface UnreadMessagesWidgetProps {
  messages: UnreadMessage[];
  onToggleSave?: () => void;
  saved?: boolean;
}

function iconForPlatform(platform: UnreadMessage['platform']): keyof typeof Ionicons.glyphMap {
  if (platform === 'Slack') return 'chatbubbles';
  return 'logo-facebook';
}

export const UnreadMessagesWidget: React.FC<UnreadMessagesWidgetProps> = ({
  messages,
  onToggleSave,
  saved = false,
}) => {
  return (
    <View style={styles.section}>
      <SectionHeader
        title="Unread Messages"
        actionText={onToggleSave ? (saved ? 'SAVED' : 'SAVE') : undefined}
        onAction={onToggleSave}
      />
      {messages.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No unread messages</Text>
          <Text style={styles.emptySubtitle}>
            Connect Slack or Messenger in Integrations to populate this section.
          </Text>
        </Card>
      ) : (
        messages.map((message) => (
          <Card key={message.id} style={styles.messageCard}>
            <View style={styles.headerRow}>
              <View style={styles.leftGroup}>
                <View style={styles.platformBadge}>
                  <Ionicons
                    name={iconForPlatform(message.platform)}
                    size={14}
                    color={colors.primary}
                  />
                </View>
                <View>
                  <Text style={styles.platformText}>{message.platform}</Text>
                  <Text style={styles.senderText}>{message.sender}</Text>
                </View>
              </View>
              <View style={styles.rightGroup}>
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{message.unreadCount}</Text>
                </View>
                <Text style={styles.timeText}>{message.time}</Text>
              </View>
            </View>
            <Text style={styles.previewText} numberOfLines={2}>
              {message.preview}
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
  messageCard: {
    marginBottom: spacing.sm,
  },
  emptyCard: {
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  platformBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  platformText: {
    ...typography.caption,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  senderText: {
    ...typography.bodyM,
    color: colors.textPrimary,
    fontWeight: '600',
    marginTop: 1,
  },
  rightGroup: {
    alignItems: 'flex-end',
  },
  countBadge: {
    minWidth: 24,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    backgroundColor: '#FFECEC',
    borderWidth: 1,
    borderColor: '#FFCCCC',
    alignItems: 'center',
    marginBottom: 2,
  },
  countText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '700',
  },
  timeText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  previewText: {
    ...typography.bodyM,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
