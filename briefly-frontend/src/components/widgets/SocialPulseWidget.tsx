import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing } from '../../theme';
import { Card, SectionHeader } from '../common';
import { useAppPalette } from '../../theme/useAppPalette';
import type { SocialPost, SocialPulse } from '../../types';
import { translateRelativeTimeText } from '../../utils/uiLabels';

interface SocialPulseWidgetProps {
  socialPulse: SocialPulse;
  onOpenItem?: (platform: 'twitter' | 'linkedin', item: SocialPost) => void;
  onToggleSaveItem?: (platform: 'twitter' | 'linkedin', item: SocialPost) => void;
  isItemSaved?: (platform: 'twitter' | 'linkedin', item: SocialPost) => boolean;
}

export const SocialPulseWidget: React.FC<SocialPulseWidgetProps> = React.memo(({
  socialPulse,
  onOpenItem,
  onToggleSaveItem,
  isItemSaved,
}) => {
  const { t } = useTranslation();
  const { palette } = useAppPalette();
  const twitterItems = socialPulse.twitterItems?.length ? socialPulse.twitterItems : [socialPulse.twitter];
  const linkedinItems = socialPulse.linkedinItems?.length
    ? socialPulse.linkedinItems
    : [socialPulse.linkedin];

  const renderCard = (
    platform: 'twitter' | 'linkedin',
    item: SocialPost
  ) => {
    const iconName = platform === 'twitter' ? 'logo-twitter' : 'logo-linkedin';
    const iconColor = platform === 'twitter' ? '#1DA1F2' : '#0A66C2';
    const saved = isItemSaved?.(platform, item) ?? false;

    return (
      <TouchableOpacity
        key={`${platform}:${item.id}`}
        activeOpacity={onOpenItem ? 0.82 : 1}
        disabled={!onOpenItem}
        onPress={() => onOpenItem?.(platform, item)}
      >
        <Card style={styles.socialCard}>
          <View style={styles.socialIconRow}>
            <Ionicons name={iconName} size={20} color={iconColor} />
            <Text style={[styles.socialPlatform, { color: palette.textPrimary }]}>
              {platform === 'twitter' ? t('widgets.twitter') : t('widgets.linkedin')}
            </Text>
            <Text style={[styles.socialTime, { color: palette.textMuted }]}>
              {translateRelativeTimeText(t, item.time)}
            </Text>
            {onToggleSaveItem ? (
              <TouchableOpacity
                onPress={() => onToggleSaveItem(platform, item)}
                style={styles.heartButton}
              >
                <Ionicons
                  name={saved ? 'heart' : 'heart-outline'}
                  size={18}
                  color={saved ? '#EF4444' : palette.textMuted}
                />
              </TouchableOpacity>
            ) : null}
          </View>
          <Text style={[styles.socialQuote, { color: palette.textSecondary }]}>{item.text}</Text>
          <Text style={[styles.socialAuthor, { color: palette.textPrimary }]}>{item.author}</Text>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.section}>
      <SectionHeader title={t('widgets.socialPulse')} />
      {twitterItems.map((item) => renderCard('twitter', item))}
      {linkedinItems.map((item) => renderCard('linkedin', item))}
    </View>
  );
});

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
  heartButton: {
    marginLeft: spacing.sm,
    padding: spacing.xs,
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
