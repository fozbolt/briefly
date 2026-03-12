import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { Button, Card, Header, ProgressBar, Toggle } from '../../components/common';
import { Ionicons } from '@expo/vector-icons';
import { mockDigestSchedule } from '../../data/mockData';
import {
  getDigestSchedule,
  setDigestSchedule,
  type DigestScheduleItem,
} from '../../services/preferencesService';

interface NotificationScheduleScreenProps {
  navigation: any;
  route?: {
    params?: {
      context?: 'setup' | 'app';
    };
  };
}

export const NotificationScheduleScreen: React.FC<NotificationScheduleScreenProps> = ({
  navigation,
  route,
}) => {
  const { isDark, palette } = useAppPalette();
  const isSetupFlow = route?.params?.context === 'setup';
  const [digests, setDigests] = useState<DigestScheduleItem[]>(
    mockDigestSchedule.map((item) => ({ ...item }))
  );

  useEffect(() => {
    let mounted = true;
    const loadSchedule = async () => {
      const schedule = await getDigestSchedule();
      if (mounted) {
        setDigests(schedule);
      }
    };
    loadSchedule();
    return () => {
      mounted = false;
    };
  }, []);

  const handleToggle = (id: string) => {
    setDigests((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      );
      setDigestSchedule(next).catch(() => {
        // keep UI responsive even if persistence fails
      });
      return next;
    });
  };

  const handleNext = () => {
    if (isSetupFlow) {
      navigation.navigate('FeedPreferences');
      return;
    }
    navigation.goBack();
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleCheckmark = () => {
    handleNext();
  };

  const handleAddDigest = () => {
    const newId = String(digests.length + 1);
    setDigests((prev) => {
      const next = [
        ...prev,
        {
          id: newId,
          name: 'Custom Digest',
          subtitle: 'Set your own schedule',
          icon: '🔔',
          time: '03:00 PM',
          enabled: true,
        },
      ];
      setDigestSchedule(next).catch(() => {
        // keep UI responsive even if persistence fails
      });
      return next;
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={palette.surface}
      />
      <Header
        title="Notification Schedule"
        onBack={handleBack}
        rightIcon="checkmark"
        onRightPress={handleCheckmark}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isSetupFlow && (
          <ProgressBar
            step={1}
            totalSteps={3}
            label="STEP 1 OF 3"
            showPercentage
          />
        )}

        {/* Heading */}
        <Text style={[styles.heading, { color: palette.textPrimary }]}>Choose your digest times</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Get curated news updates at the times that suit your routine best.
        </Text>

        {/* Digest Cards */}
        <View style={styles.cardsContainer}>
          {digests.map((digest) => (
            <Card key={digest.id} style={styles.digestCard}>
              <View style={styles.digestHeader}>
                <View style={styles.digestLeft}>
                  <Text style={styles.digestIcon}>{digest.icon}</Text>
                  <View style={styles.digestInfo}>
                    <Text style={[styles.digestName, { color: palette.textPrimary }]}>{digest.name}</Text>
                    <Text style={[styles.digestSubtitle, { color: palette.textSecondary }]}>{digest.subtitle}</Text>
                  </View>
                </View>
                <Toggle
                  value={digest.enabled}
                  onToggle={() => handleToggle(digest.id)}
                />
              </View>
              <View style={[styles.timeRow, { borderTopColor: palette.divider }]}>
                <Text style={[styles.timeLabel, { color: palette.textSecondary }]}>Time:</Text>
                <View
                  style={[
                    styles.timeDisplay,
                    { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
                  ]}
                >
                  <Ionicons
                    name="time-outline"
                    size={16}
                    color={colors.primary}
                  />
                  <Text style={styles.timeText}>{digest.time}</Text>
                </View>
              </View>
            </Card>
          ))}
        </View>

        {/* Add Another Button */}
        <TouchableOpacity style={styles.addButton} onPress={handleAddDigest}>
          <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
          <Text style={styles.addButtonText}>Add another digest time</Text>
        </TouchableOpacity>

        {/* Info Box */}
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
            Urgent breaking news alerts will still be delivered instantly
            regardless of your digest schedule.
          </Text>
        </View>

        {/* Next Button */}
        <Button
          title={isSetupFlow ? 'Next' : 'Save Schedule'}
          onPress={handleNext}
          variant="primary"
        />
      </ScrollView>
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
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodyL,
    color: colors.textSecondary,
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
    color: colors.textPrimary,
    marginBottom: 2,
  },
  digestSubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  timeLabel: {
    ...typography.bodyS,
    color: colors.textSecondary,
    marginRight: spacing.sm,
  },
  timeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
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
    backgroundColor: colors.primaryLight,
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
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
});

export default NotificationScheduleScreen;
