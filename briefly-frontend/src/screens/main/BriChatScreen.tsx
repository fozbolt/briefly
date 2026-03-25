import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { useAppPalette } from '../../theme/useAppPalette';
import { sendBriMessage } from '../../services/chatService';
import type { ChatTurn } from '../../services/chatService';
import { getCurrentUserProfile, getPreferredDisplayName } from '../../services/authService';
import { getLanguage } from '../../services/preferencesService';
import {
  buildNewConversation,
  createBriId,
  getBriConversationStore,
  saveBriConversationStore,
  type BriChatMessage,
  type BriConversation,
} from '../../services/briConversationService';
import { getUserInitials } from '../../utils/profile';
import { normalizeTextForSpeech } from '../../utils/speechText';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/types';

type BriChatScreenProps = BottomTabScreenProps<MainTabParamList, 'Bri'>;

type SpeechRecognitionPermissionResult = { granted?: boolean };
type SpeechRecognitionStartOptions = {
  lang?: string;
  interimResults?: boolean;
  maxAlternatives?: number;
  continuous?: boolean;
};
type SpeechRecognitionModuleLike = {
  isRecognitionAvailable: () => boolean;
  requestPermissionsAsync: () => Promise<SpeechRecognitionPermissionResult>;
  start: (options: SpeechRecognitionStartOptions) => void;
  stop: () => void;
};
type UseSpeechEventLike = (eventName: string, handler: (event?: any) => void) => void;

function loadSpeechRuntime(): {
  module: SpeechRecognitionModuleLike | null;
  useEvent: UseSpeechEventLike | null;
} {
  try {
    const runtime = require('expo-speech-recognition') as {
      ExpoSpeechRecognitionModule?: SpeechRecognitionModuleLike;
      useSpeechRecognitionEvent?: UseSpeechEventLike;
    };
    return {
      module: runtime.ExpoSpeechRecognitionModule ?? null,
      useEvent: runtime.useSpeechRecognitionEvent ?? null,
    };
  } catch {
    return {
      module: null,
      useEvent: null,
    };
  }
}

const speechRuntime = loadSpeechRuntime();
const SpeechRecognitionModule = speechRuntime.module;

/**
 * No-op hook that maintains the Rules of Hooks contract when
 * expo-speech-recognition is unavailable. Always calls useCallback
 * so hook call count is stable across renders.
 */
function useNoopSpeechEvent(_eventName: string, handler: (event?: any) => void): void {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useCallback(handler, [handler]);
}

const useSpeechRecognitionEventSafe: UseSpeechEventLike =
  speechRuntime.useEvent ?? useNoopSpeechEvent;
const VOICE_LOCALES: Record<string, string> = {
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

function buildInitialMessage(t: TFunction): BriChatMessage {
  return {
    id: 'm1',
    sender: 'bri',
    text: t('bri.initialMessage'),
    time: t('listen.updated'),
  };
}

function getTimeLabel(): string {
  const now = new Date();
  const hour = now.getHours().toString().padStart(2, '0');
  const minute = now.getMinutes().toString().padStart(2, '0');
  return `${hour}:${minute}`;
}

function pickAppContextSuggestion(t: TFunction): string {
  const pool = [
    t('bri.appSuggestTopNews'),
    t('bri.appSuggestThreeThings'),
    t('bri.appSuggestSummarizeDigest'),
    t('bri.appSuggestShowWeather'),
    t('bri.appSuggestShowPortfolio'),
    t('bri.appSuggestManageWidgets'),
    t('bri.appSuggestChangeSettings'),
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

function buildSuggestions(t: TFunction, messages: BriChatMessage[]): string[] {
  const appSuggestion = pickAppContextSuggestion(t);
  const lastUser = [...messages].reverse().find((message) => message.sender === 'user');
  if (!lastUser) {
    return [
      appSuggestion,
      t('bri.helpMePlanTomorrow'),
      t('bri.explainQuantumComputing'),
      t('bri.giveWorkoutMealPlan'),
    ];
  }

  const text = lastUser.text.toLowerCase();
  if (text.includes('code') || text.includes('bug') || text.includes('react')) {
    return [
      appSuggestion,
      t('bri.reviewError'),
      t('bri.refactorFunction'),
      t('bri.writeTests'),
    ];
  }
  if (text.includes('travel') || text.includes('trip')) {
    return [
      appSuggestion,
      t('bri.planItinerary'),
      t('bri.packingList'),
      t('bri.estimateBudget'),
    ];
  }
  if (text.includes('invest') || text.includes('stock') || text.includes('crypto')) {
    return [
      appSuggestion,
      t('bri.explainAsset'),
      t('bri.compareEtfs'),
      t('bri.buildPortfolio'),
    ];
  }
  if (text.includes('study') || text.includes('learn') || text.includes('explain')) {
    return [
      appSuggestion,
      t('bri.teachWithExamples'),
      t('bri.createLearningPlan'),
      t('bri.giveQuiz'),
    ];
  }

  return [
    appSuggestion,
    t('bri.shortAnswer'),
    t('bri.detailedAnswer'),
    t('bri.actionPlan'),
  ];
}

function deriveConversationTitle(t: TFunction, messages: BriChatMessage[]): string {
  const firstUser = messages.find((message) => message.sender === 'user');
  if (!firstUser) {
    return t('bri.newChat');
  }
  const trimmed = firstUser.text.trim();
  if (trimmed.length <= 28) {
    return trimmed;
  }
  return `${trimmed.slice(0, 28)}...`;
}

export const BriChatScreen: React.FC<BriChatScreenProps> = () => {
  const { t } = useTranslation();
  const { isDark, palette } = useAppPalette();
  const initialMessage = useMemo(() => buildInitialMessage(t), [t]);
  const [conversations, setConversations] = useState<BriConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>('');
  const [userInitials, setUserInitials] = useState('BR');
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState<boolean>(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [pendingImageUri, setPendingImageUri] = useState<string | null>(null);
  const [storeReady, setStoreReady] = useState(false);
  const conversationsRef = useRef<BriConversation[]>([]);
  const activeConversationIdRef = useRef('');
  const preferredVoiceRef = useRef<string | undefined>(undefined);
  const speechLanguageRef = useRef<string>('en-US');

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId),
    [activeConversationId, conversations]
  );
  const messages = activeConversation?.messages ?? [initialMessage];
  const suggestions = useMemo(() => buildSuggestions(t, messages), [messages, t]);

  useSpeechRecognitionEventSafe('start', () => {
    setIsListening(true);
  });

  useSpeechRecognitionEventSafe('end', () => {
    setIsListening(false);
  });

  useSpeechRecognitionEventSafe('result', (event: any) => {
    const transcript = event?.results?.[0]?.transcript;
    if (typeof transcript === 'string' && transcript.trim().length > 0) {
      setMessageText(transcript.trim());
    }
  });

  useSpeechRecognitionEventSafe('error', () => {
    setIsListening(false);
  });

  const persistStore = async (nextConversations: BriConversation[], nextActiveId: string) => {
    await saveBriConversationStore({
      activeConversationId: nextActiveId,
      conversations: nextConversations,
    });
  };

  const commitConversationState = (
    nextConversations: BriConversation[],
    nextActiveId: string
  ) => {
    conversationsRef.current = nextConversations;
    activeConversationIdRef.current = nextActiveId;
    setConversations(nextConversations);
    setActiveConversationId(nextActiveId);
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const [store, user] = await Promise.all([
        getBriConversationStore(initialMessage),
        getCurrentUserProfile(),
      ]);
      if (!mounted) return;
      conversationsRef.current = store.conversations;
      activeConversationIdRef.current = store.activeConversationId;
      setConversations(store.conversations);
      setActiveConversationId(store.activeConversationId);
      setUserInitials(getUserInitials(getPreferredDisplayName(user), user?.email));
      setStoreReady(true);
    };
    load();
    return () => {
      mounted = false;
    };
  }, [initialMessage]);

  useEffect(() => {
    let mounted = true;
    const checkAvailability = async () => {
      try {
        if (!SpeechRecognitionModule) {
          if (mounted) {
            setSpeechAvailable(false);
          }
          return;
        }
        const available = SpeechRecognitionModule.isRecognitionAvailable();
        if (mounted) {
          setSpeechAvailable(Boolean(available));
        }
      } catch {
        if (mounted) {
          setSpeechAvailable(false);
        }
      }
    };
    checkAvailability();
    return () => {
      mounted = false;
      try {
        SpeechRecognitionModule?.stop();
      } catch {
        // noop
      }
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const resolveVoice = async () => {
      try {
        const preferredLanguage = (await getLanguage().catch(() => 'en')) ?? 'en';
        const locale = VOICE_LOCALES[preferredLanguage.toLowerCase()] ?? 'en-US';
        speechLanguageRef.current = locale;
        const voices = await Speech.getAvailableVoicesAsync();
        const matching = voices.filter(
          (voice) =>
            typeof voice.language === 'string' &&
            voice.language.toLowerCase().startsWith(preferredLanguage.toLowerCase())
        );
        const enhanced = matching.find((voice) =>
          String(voice.quality ?? '').toLowerCase().includes('enhanced')
        );
        if (mounted) {
          preferredVoiceRef.current = (enhanced ?? matching[0])?.identifier;
        }
      } catch {
        preferredVoiceRef.current = undefined;
        speechLanguageRef.current = 'en-US';
      }
    };

    resolveVoice();
    return () => {
      mounted = false;
      setSpeakingMessageId(null);
      Speech.stop();
    };
  }, []);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    if (!storeReady || !activeConversationId || conversations.length === 0) {
      return;
    }
    persistStore(conversations, activeConversationId).catch(() => {
      // Keep UI responsive.
    });
  }, [activeConversationId, conversations, storeReady]);

  const updateConversationById = (
    conversationId: string,
    updater: (conversation: BriConversation) => BriConversation
  ): BriConversation | null => {
    const currentConversations = conversationsRef.current;
    let updated: BriConversation | null = null;
    const next = currentConversations.map((conversation) => {
      if (conversation.id !== conversationId) {
        return conversation;
      }
      updated = updater(conversation);
      return updated;
    });
    if (!updated) {
      return null;
    }
    conversationsRef.current = next;
    setConversations(next);
    return updated;
  };

  const createNewConversation = () => {
    const conversation = buildNewConversation(initialMessage);
    const next = [conversation, ...conversationsRef.current];
    commitConversationState(next, conversation.id);
    setMessageText('');
  };

  const deleteActiveConversation = () => {
    const currentActiveId = activeConversationIdRef.current;
    if (!currentActiveId) {
      return;
    }

    if (conversationsRef.current.length <= 1) {
      const replacement = buildNewConversation(initialMessage);
      commitConversationState([replacement], replacement.id);
      setMessageText('');
      return;
    }

    const next = conversationsRef.current.filter((conversation) => conversation.id !== currentActiveId);
    const nextActiveId = next[0].id;
    commitConversationState(next, nextActiveId);
    setMessageText('');
  };

  const renderBriAvatar = () => (
    <View
      style={[
        styles.briAvatar,
        { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
      ]}
    >
      <Ionicons name="sparkles" size={18} color={colors.primary} />
    </View>
  );

  const renderUserAvatar = () => (
    <View
      style={[
        styles.userAvatar,
        { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
      ]}
    >
      <Text style={[styles.userAvatarText, { color: colors.primary }]}>{userInitials}</Text>
    </View>
  );

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    const imageUri = pendingImageUri;
    const conversationId = activeConversationIdRef.current;
    if ((!trimmed && !imageUri) || isSending || !conversationId) {
      return;
    }

    const userMessage: BriChatMessage = {
      id: createBriId('user'),
      sender: 'user',
      text: trimmed || (imageUri ? t('bri.sentImage') : ''),
      time: getTimeLabel(),
      imageUri: imageUri || undefined,
    };

    const updatedConversation = updateConversationById(conversationId, (conversation) => {
      const updatedMessages = [...conversation.messages, userMessage];
      return {
        ...conversation,
        title: deriveConversationTitle(t, updatedMessages),
        messages: updatedMessages,
        updatedAt: new Date().toISOString(),
      };
    });
    setMessageText('');
    setPendingImageUri(null);
    setIsSending(true);

    if (imageUri) {
      const briReply: BriChatMessage = {
        id: createBriId('bri'),
        sender: 'bri',
        text: t('bri.imageReceived'),
        time: getTimeLabel(),
      };
      updateConversationById(conversationId, (conversation) => ({
        ...conversation,
        messages: [...conversation.messages, briReply],
        updatedAt: new Date().toISOString(),
      }));
      setIsSending(false);
      return;
    }

    try {
      const history: ChatTurn[] = (updatedConversation?.messages ?? []).map((item) => ({
        role: item.sender === 'user' ? 'user' : 'assistant',
        content: item.imageUri && !item.text.trim() ? '[User sent an image]' : item.text,
      }));
      const reply = await sendBriMessage(trimmed, history);
      const briMessage: BriChatMessage = {
        id: createBriId('bri'),
        sender: 'bri',
        text: reply,
        time: getTimeLabel(),
      };
      updateConversationById(conversationId, (conversation) => ({
        ...conversation,
        messages: [...conversation.messages, briMessage],
        updatedAt: new Date().toISOString(),
      }));
    } catch {
      const errorMessage: BriChatMessage = {
        id: createBriId('bri-err'),
        sender: 'bri',
        text: t('bri.couldNotProcess'),
        time: getTimeLabel(),
      };
      updateConversationById(conversationId, (conversation) => ({
        ...conversation,
        messages: [...conversation.messages, errorMessage],
        updatedAt: new Date().toISOString(),
      }));
    } finally {
      setIsSending(false);
    }
  };

  const toggleVoiceInput = async () => {
    if (isSending) {
      return;
    }

    if (!speechAvailable) {
      Alert.alert(
        t('bri.voiceUnavailable'),
        t('bri.voiceUnavailableMessage')
      );
      return;
    }

    if (isListening) {
      try {
        SpeechRecognitionModule?.stop();
      } catch {
        setIsListening(false);
      }
      return;
    }

    try {
      if (!SpeechRecognitionModule) {
        throw new Error('Speech recognition module unavailable');
      }
      const permission = await SpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(t('bri.permissionNeeded'), t('bri.permissionMessage'));
        return;
      }
      const preferredLanguage = (await getLanguage().catch(() => 'en')) ?? 'en';
      const locale = VOICE_LOCALES[preferredLanguage.toLowerCase()] ?? 'en-US';

      SpeechRecognitionModule.start({
        lang: locale,
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
      });
    } catch {
      Alert.alert(
        t('bri.voiceUnavailable'),
        t('bri.voiceUnavailableStart')
      );
      setIsListening(false);
    }
  };

  const toggleSpeakMessage = async (message: BriChatMessage) => {
    if (message.sender !== 'bri') {
      return;
    }

    if (speakingMessageId === message.id) {
      await Speech.stop();
      setSpeakingMessageId(null);
      return;
    }

    await Speech.stop();
    setSpeakingMessageId(message.id);
    Speech.speak(normalizeTextForSpeech(message.text, speechLanguageRef.current), {
      language: speechLanguageRef.current,
      voice: preferredVoiceRef.current,
      rate: 0.98,
      pitch: 1,
      useApplicationAudioSession: true,
      onDone: () => setSpeakingMessageId((current) => (current === message.id ? null : current)),
      onStopped: () => setSpeakingMessageId((current) => (current === message.id ? null : current)),
      onError: () => {
        setSpeakingMessageId((current) => (current === message.id ? null : current));
        Alert.alert(t('bri.speechUnavailable'), t('bri.speechUnavailableMessage'));
      },
    });
  };

  const handleAttachImage = () => {
    if (isSending) return;
    Alert.alert(
      t('bri.attachImage'),
      t('bri.attachImageMessage'),
      [
        {
          text: t('bri.photoLibrary'),
          onPress: async () => {
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 0.7,
            });
            if (!result.canceled && result.assets[0]) {
              setPendingImageUri(result.assets[0].uri);
            }
          },
        },
        {
          text: t('bri.camera'),
          onPress: async () => {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert(t('bri.permissionNeeded'), t('bri.cameraPermissionMessage'));
              return;
            }
            const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
            if (!result.canceled && result.assets[0]) {
              setPendingImageUri(result.assets[0].uri);
            }
          },
        },
        { text: t('common.cancel'), style: 'cancel' },
      ]
    );
  };

  const renderMessage = (message: BriChatMessage) => {
    const isBri = message.sender === 'bri';

    return (
      <View
        key={message.id}
        style={[styles.messageRow, isBri ? styles.messageRowLeft : styles.messageRowRight]}
      >
        {isBri && renderBriAvatar()}
        <View style={styles.messageContent}>
          <View
            style={[
              styles.messageBubble,
              isBri ? styles.briBubble : styles.userBubble,
              isBri ? { backgroundColor: isDark ? palette.surface : '#F0F4F8' } : null,
            ]}
          >
            {message.imageUri ? (
              <Image
                source={{ uri: message.imageUri }}
                style={styles.chatImage}
                resizeMode="cover"
              />
            ) : null}
            <Text
              style={[
                styles.messageText,
                isBri ? styles.briMessageText : styles.userMessageText,
                isBri ? { color: palette.textPrimary } : null,
              ]}
            >
              {message.text}
            </Text>
            {isBri && (
              <TouchableOpacity
                style={styles.speakButton}
                onPress={() => toggleSpeakMessage(message)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={speakingMessageId === message.id ? 'stop-circle' : 'volume-high-outline'}
                  size={18}
                  color={colors.primary}
                />
                <Text style={styles.speakButtonText}>
                  {speakingMessageId === message.id ? t('bri.stopAudio') : t('bri.playAudio')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          <Text
            style={[
              styles.messageTimestamp,
              isBri ? styles.timestampLeft : styles.timestampRight,
              { color: palette.textMuted },
            ]}
          >
            {isBri ? t('bri.title') : t('bri.you')} {'\u2022'} {message.time}
          </Text>
        </View>
        {!isBri && renderUserAvatar()}
      </View>
    );
  };

  const renderDeleteAction = () => (
    <TouchableOpacity
      style={styles.headerAction}
      onPress={() => {
        Alert.alert(
          t('bri.deleteConversation'),
          t('bri.deleteConversationMessage'),
          [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('bri.delete'), style: 'destructive', onPress: deleteActiveConversation },
          ]
        );
      }}
    >
      <Ionicons name="trash-outline" size={20} color={palette.textPrimary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={['top', 'left', 'right']}
    >
      <View
        style={[
          styles.topBar,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
      >
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.headerIcon,
              { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight },
            ]}
          >
            <Ionicons name="sparkles" size={20} color={colors.primary} />
          </View>
          <View style={styles.headerTitleGroup}>
            <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>{t('bri.title')}</Text>
            <View style={styles.headerStatusRow}>
              <View style={styles.onlineDot} />
              <Text style={[styles.headerSubtitle, { color: palette.textSecondary }]}>
                {isSending ? t('bri.thinking') : t('bri.connected')}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerAction} onPress={createNewConversation}>
            <Ionicons name="add-circle-outline" size={22} color={palette.textPrimary} />
          </TouchableOpacity>
          {renderDeleteAction()}
        </View>
      </View>

      <ScrollView
        horizontal
        style={[
          styles.conversationTabs,
          { backgroundColor: palette.surface, borderBottomColor: palette.divider },
        ]}
        contentContainerStyle={styles.conversationTabsContent}
        showsHorizontalScrollIndicator={false}
      >
        {conversations.map((conversation) => {
          const active = conversation.id === activeConversationId;
          return (
            <TouchableOpacity
              key={conversation.id}
              style={[
                styles.conversationChip,
                {
                  backgroundColor: palette.surfaceAlt,
                  borderColor: palette.border,
                },
                active
                  ? {
                      backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : colors.primaryLight,
                      borderColor: colors.primary,
                    }
                  : null,
              ]}
              onPress={() => setActiveConversationId(conversation.id)}
            >
              <Text
                style={[
                  styles.conversationChipText,
                  { color: palette.textSecondary },
                  active && styles.conversationChipTextActive,
                ]}
                numberOfLines={1}
              >
                {conversation.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={styles.chatScrollView}
          contentContainerStyle={styles.chatScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((message) => renderMessage(message))}

          {suggestions.length > 0 && !isSending && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestionsContent}
              style={styles.suggestionsScroll}
            >
              {suggestions.map((suggestion) => (
                <TouchableOpacity
                  key={suggestion}
                  style={[
                    styles.suggestionChip,
                    {
                      backgroundColor: isDark ? palette.surface : colors.white,
                      borderColor: colors.primary,
                    },
                  ]}
                  onPress={() => sendMessage(suggestion)}
                >
                  <Text style={styles.suggestionChipText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </ScrollView>

        {pendingImageUri ? (
          <View style={[styles.imagePreviewStrip, { backgroundColor: palette.surface }]}>
            <Image source={{ uri: pendingImageUri }} style={styles.imagePreviewThumb} />
            <TouchableOpacity
              style={styles.imagePreviewRemove}
              onPress={() => setPendingImageUri(null)}
            >
              <Ionicons name="close-circle" size={22} color={colors.error} />
            </TouchableOpacity>
          </View>
        ) : null}

        <SafeAreaView
          edges={['bottom']}
          style={[
            styles.inputBarSafe,
            { backgroundColor: palette.surface, borderTopColor: palette.divider },
          ]}
        >
          <View style={styles.inputBar}>
            <TouchableOpacity
              style={[
                styles.attachButton,
                {
                  backgroundColor: palette.surface,
                  borderColor: isDark ? palette.border : colors.primary,
                },
              ]}
              onPress={handleAttachImage}
              disabled={isSending}
            >
              <Ionicons name="image-outline" size={18} color={colors.primary} />
            </TouchableOpacity>
            <TextInput
              style={[
                styles.textInput,
                {
                  color: palette.textPrimary,
                  backgroundColor: palette.surfaceAlt,
                },
              ]}
              placeholder={t('bri.askBri')}
              placeholderTextColor={palette.textMuted}
              value={messageText}
              onChangeText={setMessageText}
              multiline={false}
              editable={!isSending}
            />
            <TouchableOpacity
              style={[
                styles.micButton,
                {
                  backgroundColor: isListening ? colors.primary : palette.surface,
                  borderColor: isDark ? palette.border : colors.primary,
                },
                isListening && styles.micButtonActive,
              ]}
              onPress={toggleVoiceInput}
              disabled={isSending}
            >
              <Ionicons name={isListening ? 'mic' : 'mic-outline'} size={18} color={isListening ? colors.white : colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sendButton, isSending && styles.sendButtonDisabled]}
              onPress={() => sendMessage(messageText)}
              disabled={isSending}
            >
              <Ionicons name="arrow-up" size={20} color={colors.white} />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  headerTitleGroup: {
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.headingS,
    color: colors.textPrimary,
  },
  headerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
    marginRight: spacing.xs,
  },
  headerSubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAction: {
    padding: spacing.xs,
    marginLeft: spacing.sm,
  },
  conversationTabs: {
    maxHeight: 52,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  conversationTabsContent: {
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  conversationChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.full,
    backgroundColor: colors.backgroundAlt,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginRight: spacing.sm,
    maxWidth: 180,
  },
  conversationChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  conversationChipText: {
    ...typography.bodyS,
    color: colors.textSecondary,
  },
  conversationChipTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  keyboardAvoid: {
    flex: 1,
  },
  chatScrollView: {
    flex: 1,
  },
  chatScrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: spacing.xl,
    alignItems: 'flex-start',
  },
  messageRowLeft: {
    justifyContent: 'flex-start',
  },
  messageRowRight: {
    justifyContent: 'flex-end',
  },
  messageContent: {
    flex: 1,
    maxWidth: '80%',
  },
  briAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
    marginTop: 2,
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
    marginTop: 2,
  },
  userAvatarText: {
    ...typography.bodyS,
    color: colors.primary,
    fontWeight: '700',
  },
  messageBubble: {
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  briBubble: {
    backgroundColor: '#F0F4F8',
    borderTopLeftRadius: spacing.xs,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderTopRightRadius: spacing.xs,
  },
  messageText: {
    ...typography.bodyM,
    lineHeight: 22,
  },
  speakButton: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  speakButtonText: {
    ...typography.caption,
    color: colors.primary,
    marginLeft: spacing.xs,
    fontWeight: '600',
  },
  briMessageText: {
    color: colors.textPrimary,
  },
  userMessageText: {
    color: colors.white,
  },
  messageTimestamp: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  timestampLeft: {
    textAlign: 'left',
  },
  timestampRight: {
    textAlign: 'right',
  },
  suggestionsScroll: {
    marginTop: spacing.sm,
  },
  suggestionsContent: {
    paddingRight: spacing.lg,
  },
  suggestionChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.primary,
    marginRight: spacing.sm,
    backgroundColor: colors.white,
  },
  suggestionChipText: {
    ...typography.bodyS,
    fontWeight: '500',
    color: colors.primary,
  },
  inputBarSafe: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  textInput: {
    flex: 1,
    ...typography.bodyM,
    color: colors.textPrimary,
    backgroundColor: colors.backgroundAlt,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    maxHeight: 40,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  micButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
    backgroundColor: colors.white,
  },
  micButtonActive: {
    backgroundColor: colors.primary,
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  attachButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
    backgroundColor: colors.white,
  },
  chatImage: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xs,
  },
  imagePreviewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  imagePreviewThumb: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.md,
  },
  imagePreviewRemove: {
    marginLeft: spacing.sm,
  },
});

export default BriChatScreen;
