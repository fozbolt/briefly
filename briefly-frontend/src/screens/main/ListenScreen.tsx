import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { buildListenDigest, type ListenSection } from '../../services/listenService';
import { getCurrentUserProfile, getPreferredDisplayName } from '../../services/authService';
import { getLanguage } from '../../services/preferencesService';
import { normalizeTextForSpeech } from '../../utils/speechText';

interface ListenScreenProps {
  navigation: any;
}

const WAVE_BAR_HEIGHTS = [8, 14, 22, 38, 64, 104, 140, 104, 64, 38, 22, 14, 8];
const DEFAULT_LOCATIONS = ['Ljubljana', 'London'];
const LANGUAGE_TO_VOICE: Record<string, string> = {
  en: 'en-US',
  hr: 'hr-HR',
  de: 'de-DE',
  es: 'es-ES',
  fr: 'fr-FR',
  it: 'it-IT',
  sl: 'sl-SI',
  pt: 'pt-PT',
  nl: 'nl-NL',
  pl: 'pl-PL',
  cs: 'cs-CZ',
  sv: 'sv-SE',
  da: 'da-DK',
  fi: 'fi-FI',
  tr: 'tr-TR',
  ar: 'ar-SA',
  hi: 'hi-IN',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
};

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safe / 60);
  const remainder = safe % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

export const ListenScreen: React.FC<ListenScreenProps> = ({ navigation }) => {
  const { isDark, palette } = useAppPalette();
  const [displayName, setDisplayName] = useState('there');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [script, setScript] = useState('');
  const [sections, setSections] = useState<ListenSection[]>([]);
  const [durationSec, setDurationSec] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [generatedAt, setGeneratedAt] = useState('');
  const [playbackStatus, setPlaybackStatus] = useState('Ready');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const segmentsRef = useRef<string[]>([]);
  const currentSegmentRef = useRef(0);
  const activeSessionRef = useRef(0);
  const preferredVoiceRef = useRef<string | undefined>(undefined);
  const speechLanguageRef = useRef<string>('en-US');

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const buildSegments = (value: string): string[] => {
    const normalized = value.replace(/\s+/g, ' ').trim();
    if (!normalized) return [];

    const sentences = normalized
      .split(/(?<=[.!?])\s+/)
      .map((item) => item.trim())
      .filter(Boolean);

    const segments: string[] = [];
    let bucket = '';

    for (const sentence of sentences) {
      if (`${bucket} ${sentence}`.trim().length > 260) {
        if (bucket.trim().length > 0) {
          segments.push(bucket.trim());
        }
        bucket = sentence;
      } else {
        bucket = `${bucket} ${sentence}`.trim();
      }
    }
    if (bucket.trim().length > 0) {
      segments.push(bucket.trim());
    }
    return segments;
  };

  const resolvePreferredVoice = async () => {
    try {
      const preferredLang = (await getLanguage())?.toLowerCase() ?? 'en';
      const targetLocale = LANGUAGE_TO_VOICE[preferredLang] ?? `${preferredLang}-${preferredLang.toUpperCase()}`;
      speechLanguageRef.current = targetLocale;
      const voices = await Speech.getAvailableVoicesAsync();
      const preferredVoices = voices.filter((voice) =>
        typeof voice.language === 'string' && voice.language.toLowerCase().startsWith(preferredLang)
      );
      const enhanced = preferredVoices.find((voice) =>
        String(voice.quality ?? '').toLowerCase().includes('enhanced')
      );
      preferredVoiceRef.current = (enhanced ?? preferredVoices[0])?.identifier;
    } catch {
      preferredVoiceRef.current = undefined;
      speechLanguageRef.current = 'en-US';
    }
  };

  const beginTimer = (targetDuration: number) => {
    clearTimer();
    timerRef.current = setInterval(() => {
      setElapsedSec((prev) => {
        if (prev >= targetDuration) {
          return targetDuration;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const stopPlayback = async (status = 'Stopped', clearPosition = true) => {
    activeSessionRef.current += 1;
    await Speech.stop();
    if (clearPosition) {
      segmentsRef.current = [];
      currentSegmentRef.current = 0;
      setElapsedSec(0);
    }
    setIsPlaying(false);
    clearTimer();
    setPlaybackStatus(status);
  };

  const getSegmentIndexForElapsed = (
    elapsed: number,
    totalDuration: number,
    totalSegments: number
  ): number => {
    if (totalSegments <= 1 || totalDuration <= 0) {
      return 0;
    }
    const ratio = Math.min(0.999, Math.max(0, elapsed / totalDuration));
    return Math.min(totalSegments - 1, Math.floor(ratio * totalSegments));
  };

  const speakSegment = (sessionId: number, index: number, targetDuration: number) => {
    if (sessionId !== activeSessionRef.current) {
      return;
    }

    const nextSegment = segmentsRef.current[index];
    if (!nextSegment) {
      setIsPlaying(false);
      clearTimer();
      setElapsedSec(targetDuration);
      setPlaybackStatus('Completed');
      return;
    }

    currentSegmentRef.current = index;
    setPlaybackStatus(`Speaking section ${index + 1}/${segmentsRef.current.length}`);

    Speech.speak(normalizeTextForSpeech(nextSegment), {
      language: speechLanguageRef.current,
      voice: preferredVoiceRef.current,
      rate: 0.95,
      pitch: 1,
      useApplicationAudioSession: true,
      onDone: () => speakSegment(sessionId, index + 1, targetDuration),
      onStopped: () => {
        if (sessionId === activeSessionRef.current) {
          setIsPlaying(false);
          clearTimer();
          setPlaybackStatus('Stopped');
        }
      },
      onError: () => {
        if (sessionId === activeSessionRef.current) {
          setIsPlaying(false);
          clearTimer();
          setPlaybackStatus('Speech error');
        }
      },
    });
  };

  const playScriptNow = async (scriptText: string, targetDuration: number) => {
    const segments = buildSegments(scriptText);
    if (segments.length === 0) {
      setPlaybackStatus('No narration content');
      return;
    }

    await Speech.stop();
    activeSessionRef.current += 1;
    const sessionId = activeSessionRef.current;
    segmentsRef.current = segments;
    currentSegmentRef.current = 0;
    setElapsedSec(0);
    setIsPlaying(true);
    beginTimer(targetDuration);
    speakSegment(sessionId, 0, targetDuration);
  };

  const seekTo = async (targetSec: number, playFromSeek = isPlaying) => {
    const clamped = Math.max(0, Math.min(durationSec, Math.round(targetSec)));
    setElapsedSec(clamped);

    if (!playFromSeek) {
      setPlaybackStatus(`Ready at ${formatClock(clamped)}`);
      return;
    }

    const segments = segmentsRef.current.length > 0 ? segmentsRef.current : buildSegments(script);
    if (segments.length === 0) {
      return;
    }
    segmentsRef.current = segments;

    await Speech.stop();
    activeSessionRef.current += 1;
    const sessionId = activeSessionRef.current;
    const startIndex = getSegmentIndexForElapsed(clamped, durationSec, segments.length);
    currentSegmentRef.current = startIndex;
    setIsPlaying(true);
    beginTimer(durationSec);
    speakSegment(sessionId, startIndex, durationSec);
  };

  const handleSkip = async (deltaSeconds: number) => {
    await seekTo(elapsedSec + deltaSeconds, isPlaying);
  };

  const loadNarration = async (autoPlay = false, nameOverride?: string) => {
    setIsLoading(true);
    setPlaybackStatus('Loading');
    try {
      const payload = await buildListenDigest(nameOverride ?? displayName, DEFAULT_LOCATIONS);
      setScript(payload.script);
      setSections(payload.sections);
      setDurationSec(payload.estimatedDurationSec);
      setGeneratedAt(payload.generatedAtLabel);
      setElapsedSec(0);
      setPlaybackStatus('Ready');

      if (autoPlay) {
        await playScriptNow(payload.script, payload.estimatedDurationSec);
      }
    } catch {
      setPlaybackStatus('Load error');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayPause = async () => {
    if (isPlaying) {
      await stopPlayback('Paused', false);
      return;
    }

    if (!script.trim()) {
      await loadNarration(true);
      return;
    }

    if (elapsedSec > 0 && elapsedSec < durationSec) {
      await seekTo(elapsedSec, true);
      return;
    }

    await playScriptNow(script, durationSec);
  };

  useEffect(() => {
    resolvePreferredVoice();
    return () => {
      clearTimer();
      Speech.stop();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadCurrentUser = async () => {
      const user = await getCurrentUserProfile();
      const preferred = getPreferredDisplayName(user);
      if (mounted) {
        setDisplayName(preferred);
        await loadNarration(false, preferred);
      }
    };
    loadCurrentUser();
    return () => {
      mounted = false;
    };
  }, []);

  const sectionWindow = sections.length > 0 ? durationSec / sections.length : 0;
  const currentSectionIndex = sectionWindow > 0 ? Math.floor(elapsedSec / sectionWindow) : 0;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.topBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
      >
        <TouchableOpacity style={styles.topBarButton} onPress={() => navigation?.goBack?.()}>
          <Ionicons name="arrow-back" size={24} color={palette.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: palette.textPrimary }]}>Daily Digest</Text>
        <TouchableOpacity
          style={styles.topBarButton}
          onPress={async () => {
            await stopPlayback();
            await loadNarration();
          }}
        >
          <Ionicons name="refresh" size={22} color={palette.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#04122A', '#062C66', '#04122A']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.visualizationContainer}
        >
          <View style={styles.waveHalo} />
          <View style={styles.waveformTop}>
            {WAVE_BAR_HEIGHTS.map((height, index) => (
              <View
                key={`top-${index}`}
                style={[
                  styles.waveBar,
                  {
                    height,
                    backgroundColor: index >= 4 && index <= 8 ? '#76E4FF' : '#6EA8FF',
                  },
                ]}
              />
            ))}
          </View>
          <View style={styles.waveformBottom}>
            {WAVE_BAR_HEIGHTS.map((height, index) => (
              <View
                key={`bottom-${index}`}
                style={[
                  styles.waveBar,
                  {
                    height,
                    backgroundColor: index >= 4 && index <= 8 ? '#62D8FF' : '#5A8DFF',
                  },
                ]}
              />
            ))}
          </View>
          <View style={styles.centerLine} />
        </LinearGradient>

        <View style={styles.trackInfo}>
          <Text style={[styles.trackTitle, { color: palette.textPrimary }]}>
            Daily Briefing - {new Date().toLocaleDateString()}
          </Text>
          <Text style={styles.trackArtist}>Briefly AI Voice {generatedAt ? `• Updated ${generatedAt}` : ''}</Text>
          <Text style={[styles.playbackStatus, { color: palette.textMuted }]}>{playbackStatus}</Text>
        </View>

        <View style={styles.progressSection}>
          <Text style={[styles.timeText, { color: palette.textMuted }]}>{formatClock(elapsedSec)}</Text>
          <View
            style={[styles.progressBarBackground, { backgroundColor: palette.surfaceAlt }]}
            onStartShouldSetResponder={() => true}
            onResponderRelease={(event) => {
              const { locationX } = event.nativeEvent;
              const ratio = Math.max(0, Math.min(1, locationX / 220));
              seekTo(ratio * durationSec, isPlaying);
            }}
          >
            <View
              style={[
                styles.progressBarFill,
                { width: `${Math.min(100, durationSec ? (elapsedSec / durationSec) * 100 : 0)}%` },
              ]}
            />
            <View
              style={[
                styles.progressThumb,
                { left: `${Math.min(100, durationSec ? (elapsedSec / durationSec) * 100 : 0)}%` },
              ]}
            />
          </View>
          <Text style={[styles.timeText, { color: palette.textMuted }]}>{formatClock(durationSec)}</Text>
        </View>

        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.controlButtonSmall} onPress={() => handleSkip(-15)}>
            <Ionicons name="play-back-outline" size={22} color={palette.textSecondary} />
            <Text style={[styles.skipLabel, { color: palette.textSecondary }]}>-15s</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.playButton}
            onPress={handlePlayPause}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={28}
                color={colors.white}
                style={!isPlaying ? { marginLeft: 3 } : undefined}
              />
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlButtonSmall} onPress={() => handleSkip(15)}>
            <Ionicons name="play-forward-outline" size={22} color={palette.textSecondary} />
            <Text style={[styles.skipLabel, { color: palette.textSecondary }]}>+15s</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.secondaryControlsRow}>
          <TouchableOpacity style={styles.controlButtonSmall} onPress={async () => stopPlayback()}>
            <Ionicons name="stop-circle-outline" size={20} color={palette.textSecondary} />
            <Text style={[styles.skipLabel, { color: palette.textSecondary }]}>Stop</Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.scriptPanel,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.scriptTitle, { color: palette.textPrimary }]}>Narration Script</Text>
          <Text style={[styles.scriptText, { color: palette.textSecondary }]} numberOfLines={6}>
            {script || 'Preparing digest narration...'}
          </Text>
        </View>

        <View style={styles.sectionsHeader}>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Today&apos;s Sections</Text>
        </View>

        {sections.map((section, index) => {
          const status =
            isPlaying
              ? index < currentSectionIndex
                ? 'Played'
                : index === currentSectionIndex
                ? 'Now Playing'
                : 'Up Next'
              : elapsedSec > 0 && index <= currentSectionIndex
              ? 'Played'
              : section.status;

          const isCurrent = isPlaying && index === currentSectionIndex;
          return (
            <TouchableOpacity
              key={section.id}
              style={[
                styles.sectionCard,
                shadows.card,
                { backgroundColor: palette.surface },
              ]}
              onPress={() => {
                const startAt = Math.round(index * sectionWindow);
                seekTo(startAt, isPlaying);
              }}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.sectionIcon,
                  { backgroundColor: palette.surfaceAlt },
                  isCurrent
                    ? {
                        backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight,
                      }
                    : null,
                ]}
              >
                <Text style={styles.sectionEmoji}>{section.icon}</Text>
              </View>
              <View style={styles.sectionInfo}>
                <Text style={[styles.sectionName, { color: palette.textPrimary }]}>{section.name}</Text>
                <Text
                  style={[
                    styles.sectionStatus,
                    { color: palette.textSecondary },
                    isCurrent && styles.sectionStatusActive,
                  ]}
                >
                  {status} {'\u2022'} {section.duration}
                </Text>
              </View>
              {isCurrent ? (
                <View style={styles.playingBars}>
                  <View style={[styles.playingBar, styles.playingBar1]} />
                  <View style={[styles.playingBar, styles.playingBar2]} />
                  <View style={[styles.playingBar, styles.playingBar3]} />
                  <View style={[styles.playingBar, styles.playingBar4]} />
                </View>
              ) : (
                <Ionicons name="checkmark-circle-outline" size={22} color={palette.textMuted} />
              )}
            </TouchableOpacity>
          );
        })}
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
    height: 260,
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  waveHalo: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: 'rgba(130, 220, 255, 0.14)',
  },
  waveformTop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: 1,
    marginTop: 16,
  },
  waveformBottom: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    transform: [{ scaleY: -1 }],
    marginBottom: 16,
  },
  waveBar: {
    width: 7,
    borderRadius: 6,
    marginHorizontal: 3,
    shadowColor: '#6EE7FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 8,
  },
  centerLine: {
    position: 'absolute',
    left: 24,
    right: 24,
    height: 2,
    backgroundColor: 'rgba(170, 234, 255, 0.95)',
    top: '50%',
    marginTop: -1,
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
  playbackStatus: {
    ...typography.bodyS,
    color: colors.textMuted,
    marginTop: spacing.xs,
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
    width: 40,
    textAlign: 'center',
  },
  progressBarBackground: {
    width: 220,
    height: 4,
    backgroundColor: colors.backgroundAlt,
    borderRadius: 2,
    marginHorizontal: spacing.sm,
    position: 'relative',
    justifyContent: 'center',
  },
  progressBarFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '0%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  progressThumb: {
    position: 'absolute',
    left: '0%',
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
    marginBottom: spacing.md,
    gap: spacing.xl,
  },
  secondaryControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2xl'],
    gap: spacing.lg,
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
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.button,
  },
  scriptPanel: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scriptTitle: {
    ...typography.bodyL,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  scriptText: {
    ...typography.bodyM,
    color: colors.textSecondary,
    lineHeight: 20,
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
    color: colors.textSecondary,
  },
  sectionStatusActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  playingBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 18,
  },
  playingBar: {
    width: 3,
    borderRadius: 2,
    marginHorizontal: 1,
    backgroundColor: colors.primary,
  },
  playingBar1: { height: 7 },
  playingBar2: { height: 13 },
  playingBar3: { height: 9 },
  playingBar4: { height: 16 },
});

export default ListenScreen;
