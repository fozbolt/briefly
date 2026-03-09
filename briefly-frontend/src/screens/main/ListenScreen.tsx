import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { mockListenSections } from '../../data/mockData';

interface ListenScreenProps {
  navigation: any;
}

const WAVE_BAR_HEIGHTS = [12, 24, 36, 20, 40, 28, 44, 16, 32, 48, 24, 36, 20, 44, 28, 16, 40, 32, 24, 36, 48, 20, 28, 40, 16];

export const ListenScreen: React.FC<ListenScreenProps> = ({ navigation }) => {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topBarButton} onPress={() => navigation?.goBack?.()}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Daily Digest</Text>
        <TouchableOpacity style={styles.topBarButton}>
          <Ionicons name="share-outline" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Audio Visualization */}
        <View style={styles.visualizationContainer}>
          <View style={styles.waveformRow}>
            {WAVE_BAR_HEIGHTS.map((height, index) => (
              <View
                key={index}
                style={[
                  styles.waveBar,
                  {
                    height,
                    backgroundColor: index < 8 ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)',
                  },
                ]}
              />
            ))}
          </View>
        </View>

        {/* Track Info */}
        <View style={styles.trackInfo}>
          <Text style={styles.trackTitle}>Daily Briefing - Oct 24</Text>
          <Text style={styles.trackArtist}>Briefly AI Voice</Text>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressSection}>
          <Text style={styles.timeText}>1:17</Text>
          <View style={styles.progressBarBackground}>
            <View style={styles.progressBarFill} />
            <View style={styles.progressThumb} />
          </View>
          <Text style={styles.timeText}>4:45</Text>
        </View>

        {/* Audio Controls */}
        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.controlButtonSmall}>
            <Ionicons name="play-back" size={20} color={colors.textSecondary} />
            <Text style={styles.skipLabel}>10</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlButton}>
            <Ionicons name="play-skip-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.playButton}
            onPress={() => setIsPlaying(!isPlaying)}
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={28}
              color={colors.white}
              style={!isPlaying ? { marginLeft: 3 } : undefined}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlButton}>
            <Ionicons name="play-skip-forward" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlButtonSmall}>
            <Ionicons name="play-forward" size={20} color={colors.textSecondary} />
            <Text style={styles.skipLabel}>30</Text>
          </TouchableOpacity>
        </View>

        {/* Today's Sections */}
        <View style={styles.sectionsHeader}>
          <Text style={styles.sectionTitle}>Today's Sections</Text>
          <TouchableOpacity>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {mockListenSections.map((section) => (
          <View key={section.id} style={[styles.sectionCard, shadows.card]}>
            <View style={[styles.sectionIcon, section.playing && styles.sectionIconActive]}>
              <Text style={styles.sectionEmoji}>{section.icon}</Text>
            </View>
            <View style={styles.sectionInfo}>
              <Text style={styles.sectionName}>{section.name}</Text>
              <Text style={[styles.sectionStatus, section.playing && styles.sectionStatusActive]}>
                {section.status} {'\u2022'} {section.duration}
              </Text>
            </View>
            {section.playing ? (
              <View style={styles.playingBars}>
                <View style={[styles.playingBar, styles.playingBar1]} />
                <View style={[styles.playingBar, styles.playingBar2]} />
                <View style={[styles.playingBar, styles.playingBar3]} />
                <View style={[styles.playingBar, styles.playingBar4]} />
              </View>
            ) : (
              <TouchableOpacity style={styles.sectionPlayButton}>
                <Ionicons name="play" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  topBarButton: {
    padding: spacing.xs,
  },
  topBarTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing['5xl'],
  },
  visualizationContainer: {
    height: 200,
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary,
    // Simulated gradient via layered views not possible in pure RN StyleSheet;
    // using primary blue as base
  },
  waveformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
  },
  waveBar: {
    width: 3,
    borderRadius: 1.5,
    marginHorizontal: 1.5,
  },
  trackInfo: {
    alignItems: 'center',
    paddingTop: spacing['2xl'],
    paddingBottom: spacing.lg,
  },
  trackTitle: {
    ...typography.headingM,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  trackArtist: {
    ...typography.bodyM,
    fontWeight: '500',
    color: colors.primary,
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing['2xl'],
    marginBottom: spacing['2xl'],
  },
  timeText: {
    ...typography.bodyS,
    fontWeight: '500',
    color: colors.textMuted,
    width: 36,
    textAlign: 'center',
  },
  progressBarBackground: {
    flex: 1,
    height: 4,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 2,
    marginHorizontal: spacing.md,
    position: 'relative',
    justifyContent: 'center',
  },
  progressBarFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '30%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  progressThumb: {
    position: 'absolute',
    left: '30%',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary,
    marginLeft: -7,
    ...shadows.elevated,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['3xl'],
    marginBottom: spacing['3xl'],
  },
  controlButtonSmall: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
  },
  skipLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: -2,
  },
  controlButton: {
    padding: spacing.lg,
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    ...shadows.button,
  },
  sectionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  viewAllText: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.primary,
  },
  sectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.backgroundAlt,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  sectionIconActive: {
    backgroundColor: colors.primaryLight,
  },
  sectionEmoji: {
    fontSize: 20,
  },
  sectionInfo: {
    flex: 1,
  },
  sectionName: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  sectionStatus: {
    ...typography.bodyS,
    color: colors.textMuted,
  },
  sectionStatusActive: {
    color: colors.primary,
    fontWeight: '500',
  },
  playingBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 20,
    width: 20,
    justifyContent: 'space-between',
  },
  playingBar: {
    width: 3,
    borderRadius: 1.5,
    backgroundColor: colors.primary,
  },
  playingBar1: {
    height: 8,
  },
  playingBar2: {
    height: 16,
  },
  playingBar3: {
    height: 12,
  },
  playingBar4: {
    height: 20,
  },
  sectionPlayButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.backgroundAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ListenScreen;
