import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Button, Card, Header, ProgressBar, Toggle } from '../../components/common';
import { borderRadius, colors, shadows, spacing, typography } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { mockDigestSchedule } from '../../data/mockData';
import {
  getDigestSchedule,
  setDigestSchedule,
  type DigestScheduleItem,
} from '../../services/preferencesService';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';

type NotificationScheduleScreenProps = NativeStackScreenProps<RootStackParamList, 'NotificationSchedule'>;

function parseTime(value: string): { hour: number; minute: number; meridiem: 'AM' | 'PM' } {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) {
    return { hour: 8, minute: 30, meridiem: 'AM' };
  }
  return {
    hour: Math.max(1, Math.min(12, Number(match[1]))),
    minute: Math.max(0, Math.min(59, Number(match[2]))),
    meridiem: match[3].toUpperCase() === 'PM' ? 'PM' : 'AM',
  };
}

function formatTime(hour: number, minute: number, meridiem: 'AM' | 'PM'): string {
  return `${String(Math.max(1, Math.min(12, hour))).padStart(2, '0')}:${String(
    Math.max(0, Math.min(59, minute))
  ).padStart(2, '0')} ${meridiem}`;
}

function formatDisplayTime(value: string, locale: string): string {
  const parsed = parseTime(value);
  const displayDate = new Date();
  let hour = parsed.hour % 12;
  if (parsed.meridiem === 'PM') {
    hour += 12;
  }
  displayDate.setHours(hour, parsed.minute, 0, 0);
  return displayDate.toLocaleTimeString(locale || undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const NotificationScheduleScreen: React.FC<NotificationScheduleScreenProps> = ({
  navigation,
  route,
}) => {
  const { t, i18n } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const isSetupFlow = route?.params?.context === 'setup';
  const [digests, setDigests] = useState<DigestScheduleItem[]>(
    mockDigestSchedule.map((item) => ({ ...item }))
  );
  const [editingDigestId, setEditingDigestId] = useState<string | null>(null);
  const [pickerHour, setPickerHour] = useState(8);
  const [pickerMinute, setPickerMinute] = useState(30);
  const [pickerMeridiem, setPickerMeridiem] = useState<'AM' | 'PM'>('AM');

  const editingDigest = useMemo(
    () => digests.find((item) => item.id === editingDigestId) ?? null,
    [digests, editingDigestId]
  );

  useEffect(() => {
    let mounted = true;
    const loadSchedule = async () => {
      try {
        const schedule = await getDigestSchedule();
        if (mounted) {
          setDigests(schedule);
        }
      } catch {
        // Keep default schedule on error
      }
    };
    void loadSchedule();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!editingDigest) {
      return;
    }
    const parsed = parseTime(editingDigest.time);
    setPickerHour(parsed.hour);
    setPickerMinute(parsed.minute);
    setPickerMeridiem(parsed.meridiem);
  }, [editingDigest]);

  const persist = async (next: DigestScheduleItem[]) => {
    try {
      await setDigestSchedule(next);
    } catch {
      Alert.alert(
        t('common.error', { defaultValue: 'Error' }),
        t('settings.saveFailed', {
          defaultValue: 'We could not save this change right now.',
        })
      );
    }
  };

  const handleToggle = (id: string) => {
    setDigests((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      );
      persist(next).catch(() => {});
      return next;
    });
  };

  const handleAddDigest = () => {
    const next = [
      ...digests,
      {
        id: `custom-${Date.now()}`,
        name: t('setup.notificationSchedule.customDigest'),
        subtitle: t('setup.notificationSchedule.customDigestSubtitle'),
        icon: '🔔',
        time: '03:00 PM',
        enabled: true,
      },
    ];
    setDigests(next);
    persist(next).catch(() => {});
  };

  const handleSaveTime = () => {
    if (!editingDigest) {
      return;
    }
    const nextTime = formatTime(pickerHour, pickerMinute, pickerMeridiem);
    setDigests((prev) => {
      const next = prev.map((item) =>
        item.id === editingDigest.id ? { ...item, time: nextTime } : item
      );
      persist(next).catch(() => {});
      return next;
    });
    setEditingDigestId(null);
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleContinue = () => {
    if (isSetupFlow) {
      navigation.navigate('FeedPreferences');
      return;
    }
    navigation.goBack();
  };

  const getDigestName = (item: DigestScheduleItem) => {
    if (item.id === '1' || item.name === 'Morning Digest') {
      return t('setup.notificationSchedule.morningDigest', { defaultValue: 'Morning Digest' });
    }
    if (item.id === '2' || item.name === 'Midday Break') {
      return t('setup.notificationSchedule.middayBreak', { defaultValue: 'Midday Break' });
    }
    if (item.id === '3' || item.name === 'Evening Recap') {
      return t('setup.notificationSchedule.eveningRecap', { defaultValue: 'Evening Recap' });
    }
    if (item.name === 'Custom Digest') {
      return t('setup.notificationSchedule.customDigest', { defaultValue: 'Custom Digest' });
    }
    return item.name;
  };

  const getDigestSubtitle = (item: DigestScheduleItem) => {
    if (item.id === '1' || item.subtitle === 'Start your day informed') {
      return t('setup.notificationSchedule.morningDigestSubtitle', {
        defaultValue: 'Start your day informed',
      });
    }
    if (item.id === '2' || item.subtitle === 'A quick lunch update') {
      return t('setup.notificationSchedule.middayBreakSubtitle', {
        defaultValue: 'A quick lunch update',
      });
    }
    if (item.id === '3' || item.subtitle === 'Wind down with the news') {
      return t('setup.notificationSchedule.eveningRecapSubtitle', {
        defaultValue: 'Wind down with the news',
      });
    }
    if (item.subtitle === 'Set your own schedule') {
      return t('setup.notificationSchedule.customDigestSubtitle', {
        defaultValue: 'Set your own schedule',
      });
    }
    return item.subtitle;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={palette.surface}
      />
      <Header
        title={t('setup.notificationSchedule.title')}
        onBack={handleBack}
        showBack
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isSetupFlow ? (
          <ProgressBar
            step={1}
            totalSteps={3}
            label={t('setup.notificationSchedule.step')}
            showPercentage
          />
        ) : null}

        <Text style={[styles.heading, { color: palette.textPrimary }]}>
          {t('setup.notificationSchedule.heading')}
        </Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          {t('setup.notificationSchedule.subtitle')}
        </Text>

        <View style={styles.cardsContainer}>
          {digests.map((digest) => (
            <Card key={digest.id} style={styles.digestCard}>
              <View style={styles.digestHeader}>
                <View style={styles.digestLeft}>
                  <Text style={styles.digestIcon}>{digest.icon}</Text>
                  <View style={styles.digestInfo}>
                    <Text style={[styles.digestName, { color: palette.textPrimary }]}>
                      {getDigestName(digest)}
                    </Text>
                    <Text style={[styles.digestSubtitle, { color: palette.textSecondary }]}>
                      {getDigestSubtitle(digest)}
                    </Text>
                  </View>
                </View>
                <Toggle value={digest.enabled} onToggle={() => handleToggle(digest.id)} />
              </View>

              <View style={[styles.timeRow, { borderTopColor: palette.divider }]}>
                <Text style={[styles.timeLabel, { color: palette.textSecondary }]}>
                  {t('setup.notificationSchedule.time')}:
                </Text>
                <TouchableOpacity
                  style={[
                    styles.timeDisplay,
                    { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                  ]}
                  activeOpacity={0.82}
                  onPress={() => setEditingDigestId(digest.id)}
                >
                  <Ionicons name="time-outline" size={16} color={colors.primary} />
                  <Text style={styles.timeText}>{formatDisplayTime(digest.time, i18n.language)}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color={colors.primary}
                    style={styles.timeChevron}
                  />
                </TouchableOpacity>
              </View>
            </Card>
          ))}
        </View>

        <TouchableOpacity style={styles.addButton} onPress={handleAddDigest}>
          <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
          <Text style={styles.addButtonText}>{t('setup.notificationSchedule.addAnother')}</Text>
        </TouchableOpacity>

        <View
          style={[
            styles.infoBox,
            { backgroundColor: isDark ? palette.surfaceAlt : colors.primaryLight },
          ]}
        >
          <Ionicons
            name="information-circle"
            size={20}
            color={colors.primary}
            style={styles.infoIcon}
          />
          <Text style={[styles.infoText, { color: palette.textSecondary }]}>
            {t('setup.notificationSchedule.infoMessage')}
          </Text>
        </View>

        {isSetupFlow ? (
          <Button
            title={t('setup.notificationSchedule.next')}
            onPress={handleContinue}
            variant="primary"
          />
        ) : null}
      </ScrollView>

      <Modal visible={Boolean(editingDigest)} animationType="fade" transparent>
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View style={[styles.timeModalCard, { backgroundColor: palette.surface }]}>
            <Text style={[styles.timeModalTitle, { color: palette.textPrimary }]}>
              {t('setup.notificationSchedule.time')}
            </Text>

            <View style={styles.timePickerRow}>
            <View style={styles.timePickerColumn}>
              <TouchableOpacity
                style={styles.timePickerButton}
                onPress={() => setPickerHour((prev) => (prev === 12 ? 1 : prev + 1))}
              >
                  <Ionicons name="chevron-up" size={20} color={colors.primary} />
                </TouchableOpacity>
                <Text style={[styles.timePickerValue, { color: palette.textPrimary }]}>
                  {String(pickerHour).padStart(2, '0')}
                </Text>
                <TouchableOpacity
                  style={styles.timePickerButton}
                  onPress={() => setPickerHour((prev) => (prev === 1 ? 12 : prev - 1))}
                >
                  <Ionicons name="chevron-down" size={20} color={colors.primary} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.timeSeparator, { color: palette.textPrimary }]}>:</Text>

              <View style={styles.timePickerColumn}>
                <TouchableOpacity
                  style={styles.timePickerButton}
                  onPress={() => setPickerMinute((prev) => (prev >= 55 ? 0 : prev + 5))}
                >
                  <Ionicons name="chevron-up" size={20} color={colors.primary} />
                </TouchableOpacity>
                <Text style={[styles.timePickerValue, { color: palette.textPrimary }]}>
                  {String(pickerMinute).padStart(2, '0')}
                </Text>
                <TouchableOpacity
                  style={styles.timePickerButton}
                  onPress={() => setPickerMinute((prev) => (prev <= 0 ? 55 : prev - 5))}
                >
                  <Ionicons name="chevron-down" size={20} color={colors.primary} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[
                  styles.meridiemButton,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                ]}
                onPress={() => setPickerMeridiem((prev) => (prev === 'AM' ? 'PM' : 'AM'))}
              >
                <Text style={styles.meridiemText}>{pickerMeridiem}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[
                  styles.modalSecondary,
                  { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
                ]}
                onPress={() => setEditingDigestId(null)}
              >
                <Text style={[styles.modalSecondaryText, { color: palette.textPrimary }]}>
                  {t('common.cancel')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalPrimary} onPress={handleSaveTime}>
                <Text style={styles.modalPrimaryText}>{t('common.save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  heading: {
    ...typography.headingL,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodyL,
    marginBottom: spacing['2xl'],
    lineHeight: 24,
  },
  cardsContainer: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  digestCard: {
    padding: spacing.lg,
  },
  digestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  digestLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  digestIcon: {
    fontSize: 28,
    marginRight: spacing.md,
  },
  digestInfo: {
    flex: 1,
  },
  digestName: {
    ...typography.bodyL,
    fontWeight: '600',
    marginBottom: 2,
  },
  digestSubtitle: {
    ...typography.bodyS,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  timeLabel: {
    ...typography.bodyS,
    marginRight: spacing.sm,
  },
  timeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  timeText: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.primary,
    marginLeft: spacing.xs,
  },
  timeChevron: {
    marginLeft: spacing.xs,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    marginBottom: spacing.xl,
  },
  addButtonText: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.primary,
    marginLeft: spacing.sm,
  },
  infoBox: {
    flexDirection: 'row',
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing['2xl'],
    alignItems: 'flex-start',
  },
  infoIcon: {
    marginRight: spacing.sm,
    marginTop: 1,
  },
  infoText: {
    ...typography.bodyS,
    flex: 1,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  timeModalCard: {
    width: '100%',
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    ...shadows.card,
  },
  timeModalTitle: {
    ...typography.headingS,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  timePickerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  timePickerColumn: {
    alignItems: 'center',
    minWidth: 56,
  },
  timePickerButton: {
    padding: spacing.xs,
  },
  timePickerValue: {
    ...typography.headingL,
    marginVertical: spacing.sm,
  },
  timeSeparator: {
    ...typography.headingL,
    marginHorizontal: spacing.md,
  },
  meridiemButton: {
    marginLeft: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  meridiemText: {
    ...typography.bodyM,
    color: colors.primary,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
  },
  modalSecondary: {
    flex: 1,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  modalSecondaryText: {
    ...typography.bodyM,
    fontWeight: '600',
  },
  modalPrimary: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  modalPrimaryText: {
    ...typography.bodyM,
    color: colors.white,
    fontWeight: '700',
  },
});

export default NotificationScheduleScreen;
