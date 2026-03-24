import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { buildListenDigest } from '../../services/listenService';
import type { ListenSection } from '../../services/listenService';
import { getCurrentUserProfile, getPreferredDisplayName } from '../../services/authService';
import { getLanguage, getWeatherLocations } from '../../services/preferencesService';
import { normalizeTextForSpeech } from '../../utils/speechText';
import { translateUiLabel } from '../../utils/uiLabels';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/types';
import { track } from '../../services/analyticsService';

type ListenScreenProps = BottomTabScreenProps<MainTabParamList, 'Listen'>;

const WAVE_BAR_HEIGHTS = [10, 14, 20, 30, 44, 60, 72, 60, 44, 30, 20, 14, 10];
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
  const { t, i18n } = useTranslation();
  const [displayName, setDisplayName] = useState('there');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [script, setScript] = useState('');
  const [sections, setSections] = useState<ListenSection[]>([]);
  const [durationSec, setDurationSec] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [generatedAt, setGeneratedAt] = useState('');
  const [playbackStatus, setPlaybackStatus] = useState('');
  const [visualizerTick, setVisualizerTick] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const segmentsRef = useRef<string[]>([]);
  const currentSegmentRef = useRef(0);
  const activeSessionRef = useRef(0);
  const preferredVoiceRef = useRef<string | undefined>(undefined);
  const speechLanguageRef = useRef<string>('en-US');
  const appLanguageRef = useRef<string>('en');

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const buildSegments = (value: string): string[] => {
    const normalized = value.replace(/\s+/g, ' ').trim();
    if (!normalized) return [];
    const appLanguage = appLanguageRef.current;
    const maxSegmentLength = appLanguage === 'hr' ? 180 : 260;

    const sentences = normalized
      .split(/(?<=[.!?])\s+|(?<=[,:;])\s+/)
      .map((item) => item.trim())
      .filter(Boolean);

    const segments: string[] = [];
    let bucket = '';

    for (const sentence of sentences) {
      if (`${bucket} ${sentence}`.trim().length > maxSegmentLength) {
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
      appLanguageRef.current = preferredLang;
      const targetLocale = LANGUAGE_TO_VOICE[preferredLang] ?? `${preferredLang}-${preferredLang.toUpperCase()}`;
      speechLanguageRef.current = targetLocale;
      const voices = await Speech.getAvailableVoicesAsync();
      const preferredVoices = voices.filter((voice) =>
        typeof voice.language === 'string' && voice.language.toLowerCase().startsWith(preferredLang)
      );
      const exactLocaleVoices = preferredVoices.filter(
        (voice) => voice.language?.toLowerCase() === targetLocale.toLowerCase()
      );
      const enhanced = exactLocaleVoices.find((voice) =>
        String(voice.quality ?? '').toLowerCase().includes('enhanced')
      ) ?? preferredVoices.find((voice) => String(voice.quality ?? '').toLowerCase().includes('enhanced'));
      const bestMatch = enhanced ?? exactLocaleVoices[0] ?? preferredVoices[0];
      preferredVoiceRef.current = preferredLang === 'hr' ? undefined : bestMatch?.identifier;
    } catch {
      preferredVoiceRef.current = undefined;
      speechLanguageRef.current = 'en-US';
      appLanguageRef.current = 'en';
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

  const stopPlayback = async (status = t('listen.stopped'), clearPosition = true) => {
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
      setPlaybackStatus(t('listen.completed'));
      track('item_read_time', {
        content_type: 'audio',
        duration_seconds: targetDuration,
        completed: true,
      });
      return;
    }

    currentSegmentRef.current = index;
    setPlaybackStatus(
      t('listen.speakingSection', { current: index + 1, total: segmentsRef.current.length })
    );

    const language = appLanguageRef.current;
    const rate = language === 'hr' ? 0.84 : 0.95;

    Speech.speak(normalizeTextForSpeech(nextSegment, language), {
      language: speechLanguageRef.current,
      voice: preferredVoiceRef.current,
      rate,
      pitch: 1,
      useApplicationAudioSession: true,
      onDone: () => speakSegment(sessionId, index + 1, targetDuration),
      onStopped: () => {
        if (sessionId === activeSessionRef.current) {
          setIsPlaying(false);
          clearTimer();
          setPlaybackStatus(t('listen.stopped'));
        }
      },
      onError: () => {
        if (sessionId === activeSessionRef.current) {
          setIsPlaying(false);
          clearTimer();
          setPlaybackStatus(t('listen.speechError'));
        }
      },
    });
  };

  const playScriptNow = async (scriptText: string, targetDuration: number) => {
    const segments = buildSegments(scriptText);
    if (segments.length === 0) {
      setPlaybackStatus(t('listen.noContent'));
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
      setPlaybackStatus(t('listen.readyAt', { time: formatClock(clamped) }));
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
    setPlaybackStatus(t('listen.loading'));
    try {
      const savedLocations = await getWeatherLocations();
      const preferredLang = (await getLanguage())?.toLowerCase() ?? appLanguageRef.current;
      appLanguageRef.current = preferredLang;
      const payload = await buildListenDigest(
        nameOverride ?? displayName,
        savedLocations,
        preferredLang
      );
      setScript(payload.script);
      setSections(payload.sections);
      setDurationSec(payload.estimatedDurationSec);
      setGeneratedAt(payload.generatedAtLabel);
      setElapsedSec(0);
      setPlaybackStatus(t('listen.ready'));

      if (autoPlay) {
        await playScriptNow(payload.script, payload.estimatedDurationSec);
      }
    } catch {
      setPlaybackStatus(t('listen.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayPause = async () => {
    if (isPlaying) {
      await stopPlayback(t('listen.paused'), false);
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

  useEffect(() => {
    if (!isPlaying) {
      setVisualizerTick(0);
      return;
    }

    const interval = setInterval(() => {
      setVisualizerTick((prev) => prev + 1);
    }, 140);

    return () => clearInterval(interval);
  }, [isPlaying]);

  const waveformHeights = useMemo(() => {
    const progress = durationSec > 0 ? elapsedSec / durationSec : 0;
    return WAVE_BAR_HEIGHTS.map((baseHeight, index) => {
      const envelope = 0.45 + Math.sin((index / (WAVE_BAR_HEIGHTS.length - 1)) * Math.PI) * 0.95;
      const motion = Math.abs(
        Math.sin(visualizerTick * 0.45 + index * 0.72 + progress * Math.PI * 3)
      );
      const activity = isPlaying ? 0.55 + motion * 0.9 : 0.3 + motion * 0.15;
      return Math.round(baseHeight + envelope * 34 * activity);
    });
  }, [durationSec, elapsedSec, isPlaying, visualizerTick]);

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
        <Text style={[styles.topBarTitle, { color: palette.textPrimary }]}>{t('listen.title')}</Text>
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
            {waveformHeights.map((height, index) => (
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
            {waveformHeights.map((height, index) => (
              <View
                key={`bottom-${index}`}
                style={[
                  styles.waveBar,
                  {
                    height: Math.round(height * 0.5),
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
            {t('listen.dailyBriefing', {
              date: new Date().toLocaleDateString(i18n.language || undefined),
            })}
          </Text>
          <Text style={styles.trackArtist}>
            {t('listen.brieflyAiVoice', {
              generatedAt: generatedAt ? `• ${t('listen.updated')} ${generatedAt}` : '',
            }).trim()}
          </Text>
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
            <Text style={[styles.skipLabel, { color: palette.textSecondary }]}>{t('listen.skip15s')}</Text>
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
            <Text style={[styles.skipLabel, { color: palette.textSecondary }]}>
              {t('listen.skip15sForward')}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.secondaryControlsRow}>
          <TouchableOpacity style={styles.controlButtonSmall} onPress={async () => stopPlayback()}>
            <Ionicons name="stop-circle-outline" size={20} color={palette.textSecondary} />
            <Text style={[styles.skipLabel, { color: palette.textSecondary }]}>{t('listen.stop')}</Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.scriptPanel,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.scriptTitle, { color: palette.textPrimary }]}>{t('listen.narrationScript')}</Text>
          <Text style={[styles.scriptText, { color: palette.textSecondary }]} numberOfLines={6}>
            {script || t('listen.scriptPlaceholder')}
          </Text>
        </View>

        <View style={styles.sectionsHeader}>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>{t('listen.todaysSections')}</Text>
        </View>

        {sections.map((section, index) => {
          const status =
            isPlaying
                ? index < currentSectionIndex
                ? t('listen.played')
                : index === currentSectionIndex
                ? t('listen.nowPlaying')
                : t('listen.upNext')
              : elapsedSec > 0 && index <= currentSectionIndex
              ? t('listen.played')
              : translateUiLabel(t, section.status);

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
                <Text style={[styles.sectionName, { color: palette.textPrimary }]}>
                  {translateUiLabel(t, section.name)}
                </Text>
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
    marginBottom: 0,
  },
  waveformBottom: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    transform: [{ scaleY: -1 }],
    marginTop: 0,
    opacity: 0.45,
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
