import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { mockUser } from '../../data/mockData';
import { sendBriMessage, type ChatTurn } from '../../services/chatService';
import {
  buildNewConversation,
  getBriConversationStore,
  saveBriConversationStore,
  type BriChatMessage,
  type BriConversation,
} from '../../services/briConversationService';

interface BriChatScreenProps {
  navigation: any;
}

const INITIAL_MESSAGE: BriChatMessage = {
  id: 'm1',
  sender: 'bri',
  text: "I'm connected. Ask me anything: coding, writing, planning, research, daily decisions, or digest topics.",
  time: 'Just now',
};

const INITIAL_SUGGESTIONS = [
  'Help me plan tomorrow',
  'Explain quantum computing simply',
  'Give me a workout + meal plan for today',
];

function getTimeLabel(): string {
  const now = new Date();
  const hour = now.getHours().toString().padStart(2, '0');
  const minute = now.getMinutes().toString().padStart(2, '0');
  return `${hour}:${minute}`;
}

function buildSuggestions(messages: BriChatMessage[]): string[] {
  const lastUser = [...messages].reverse().find((message) => message.sender === 'user');
  if (!lastUser) {
    return INITIAL_SUGGESTIONS;
  }

  const text = lastUser.text.toLowerCase();
  if (text.includes('code') || text.includes('bug') || text.includes('react')) {
    return [
      'Review my error and suggest a fix',
      'Refactor this function for readability',
      'Write tests for this feature',
    ];
  }
  if (text.includes('travel') || text.includes('trip')) {
    return [
      'Plan a 3-day city itinerary',
      'Create a lightweight packing list',
      'Estimate a travel budget',
    ];
  }
  if (text.includes('invest') || text.includes('stock') || text.includes('crypto')) {
    return [
      'Explain this asset in plain English',
      'Compare two ETFs side by side',
      'Build a conservative starter portfolio',
    ];
  }
  if (text.includes('study') || text.includes('learn') || text.includes('explain')) {
    return [
      'Teach me this with examples',
      'Create a one-week learning plan',
      'Give me a quiz on this topic',
    ];
  }

  return [
    'Give me a short answer',
    'Give me a detailed answer',
    'Turn this into an action plan',
  ];
}

function deriveConversationTitle(messages: BriChatMessage[]): string {
  const firstUser = messages.find((message) => message.sender === 'user');
  if (!firstUser) {
    return 'New Chat';
  }
  const trimmed = firstUser.text.trim();
  if (trimmed.length <= 28) {
    return trimmed;
  }
  return `${trimmed.slice(0, 28)}...`;
}

export const BriChatScreen: React.FC<BriChatScreenProps> = () => {
  const [conversations, setConversations] = useState<BriConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string>('');
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState<boolean>(false);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId),
    [activeConversationId, conversations]
  );
  const messages = activeConversation?.messages ?? [INITIAL_MESSAGE];
  const suggestions = useMemo(() => buildSuggestions(messages), [messages]);

  useSpeechRecognitionEvent('start', () => {
    setIsListening(true);
  });

  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
  });

  useSpeechRecognitionEvent('result', (event: any) => {
    const transcript = event?.results?.[0]?.transcript;
    if (typeof transcript === 'string' && transcript.trim().length > 0) {
      setMessageText(transcript.trim());
    }
  });

  useSpeechRecognitionEvent('error', () => {
    setIsListening(false);
  });

  const persistStore = async (nextConversations: BriConversation[], nextActiveId: string) => {
    await saveBriConversationStore({
      activeConversationId: nextActiveId,
      conversations: nextConversations,
    });
  };

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const store = await getBriConversationStore(INITIAL_MESSAGE);
      if (!mounted) return;
      setConversations(store.conversations);
      setActiveConversationId(store.activeConversationId);
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const checkAvailability = async () => {
      try {
        const available = ExpoSpeechRecognitionModule.isRecognitionAvailable();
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
        ExpoSpeechRecognitionModule.stop();
      } catch {
        // noop
      }
    };
  }, []);

  useEffect(() => {
    if (!activeConversationId || conversations.length === 0) {
      return;
    }
    persistStore(conversations, activeConversationId).catch(() => {
      // Keep UI responsive.
    });
    // Persistence side-effect for active-conversation switching.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversationId]);

  const updateActiveConversation = (
    updater: (conversation: BriConversation) => BriConversation
  ): BriConversation | null => {
    let updated: BriConversation | null = null;
    const next = conversations.map((conversation) => {
      if (conversation.id !== activeConversationId) {
        return conversation;
      }
      updated = updater(conversation);
      return updated;
    });
    setConversations(next);
    persistStore(next, activeConversationId).catch(() => {
      // Keep UI responsive.
    });
    return updated;
  };

  const createNewConversation = () => {
    const conversation = buildNewConversation(INITIAL_MESSAGE);
    const next = [conversation, ...conversations];
    setConversations(next);
    setActiveConversationId(conversation.id);
    setMessageText('');
    persistStore(next, conversation.id).catch(() => {
      // Keep UI responsive.
    });
  };

  const deleteActiveConversation = () => {
    if (!activeConversationId) {
      return;
    }

    if (conversations.length <= 1) {
      const replacement = buildNewConversation(INITIAL_MESSAGE);
      setConversations([replacement]);
      setActiveConversationId(replacement.id);
      setMessageText('');
      persistStore([replacement], replacement.id).catch(() => {
        // Keep UI responsive.
      });
      return;
    }

    const next = conversations.filter((conversation) => conversation.id !== activeConversationId);
    const nextActiveId = next[0].id;
    setConversations(next);
    setActiveConversationId(nextActiveId);
    setMessageText('');
    persistStore(next, nextActiveId).catch(() => {
      // Keep UI responsive.
    });
  };

  const renderBriAvatar = () => (
    <View style={styles.briAvatar}>
      <Ionicons name="sparkles" size={18} color={colors.primary} />
    </View>
  );

  const renderUserAvatar = () => (
    <Image source={{ uri: mockUser.avatar }} style={styles.userAvatar} />
  );

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending || !activeConversationId) {
      return;
    }

    const userMessage: BriChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      time: getTimeLabel(),
    };

    const updatedConversation = updateActiveConversation((conversation) => {
      const updatedMessages = [...conversation.messages, userMessage];
      return {
        ...conversation,
        title: deriveConversationTitle(updatedMessages),
        messages: updatedMessages,
        updatedAt: new Date().toISOString(),
      };
    });
    setMessageText('');
    setIsSending(true);

    try {
      const history: ChatTurn[] = (updatedConversation?.messages ?? messages).map((item) => ({
        role: item.sender === 'user' ? 'user' : 'assistant',
        content: item.text,
      }));
      const reply = await sendBriMessage(trimmed, history);
      const briMessage: BriChatMessage = {
        id: `bri-${Date.now()}`,
        sender: 'bri',
        text: reply,
        time: getTimeLabel(),
      };
      updateActiveConversation((conversation) => ({
        ...conversation,
        messages: [...conversation.messages, briMessage],
        updatedAt: new Date().toISOString(),
      }));
    } catch {
      const errorMessage: BriChatMessage = {
        id: `bri-err-${Date.now()}`,
        sender: 'bri',
        text: "Sorry, I couldn't process your request. Please try again.",
        time: getTimeLabel(),
      };
      updateActiveConversation((conversation) => ({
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
        'Voice unavailable',
        'Speech recognition is not available in this runtime. Use a development build to enable voice input.'
      );
      return;
    }

    if (isListening) {
      try {
        ExpoSpeechRecognitionModule.stop();
      } catch {
        setIsListening(false);
      }
      return;
    }

    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Please allow microphone and speech recognition to use voice input.');
        return;
      }

      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
      });
    } catch {
      Alert.alert(
        'Voice unavailable',
        'Unable to start speech recognition on this device/runtime.'
      );
      setIsListening(false);
    }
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
            ]}
          >
            <Text style={[styles.messageText, isBri ? styles.briMessageText : styles.userMessageText]}>
              {message.text}
            </Text>
          </View>
          <Text style={[styles.messageTimestamp, isBri ? styles.timestampLeft : styles.timestampRight]}>
            {isBri ? 'Bri' : 'You'} {'\u2022'} {message.time}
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
          'Delete conversation',
          'Delete the current Bri conversation?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: deleteActiveConversation },
          ]
        );
      }}
    >
      <Ionicons name="trash-outline" size={20} color={colors.textPrimary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.topBar}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Ionicons name="sparkles" size={20} color={colors.primary} />
          </View>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerTitle}>Bri</Text>
            <View style={styles.headerStatusRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.headerSubtitle}>
                {isSending ? 'Thinking…' : 'Connected'}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerAction} onPress={createNewConversation}>
            <Ionicons name="add-circle-outline" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          {renderDeleteAction()}
        </View>
      </View>

      <ScrollView
        horizontal
        style={styles.conversationTabs}
        contentContainerStyle={styles.conversationTabsContent}
        showsHorizontalScrollIndicator={false}
      >
        {conversations.map((conversation) => {
          const active = conversation.id === activeConversationId;
          return (
            <TouchableOpacity
              key={conversation.id}
              style={[styles.conversationChip, active && styles.conversationChipActive]}
              onPress={() => setActiveConversationId(conversation.id)}
            >
              <Text style={[styles.conversationChipText, active && styles.conversationChipTextActive]} numberOfLines={1}>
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
                  style={styles.suggestionChip}
                  onPress={() => sendMessage(suggestion)}
                >
                  <Text style={styles.suggestionChipText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={styles.inputBarSafe}>
          <View style={styles.inputBar}>
            <TextInput
              style={styles.textInput}
              placeholder="Ask Bri anything..."
              placeholderTextColor={colors.textMuted}
              value={messageText}
              onChangeText={setMessageText}
              multiline={false}
              editable={!isSending}
            />
            <TouchableOpacity
              style={[styles.micButton, isListening && styles.micButtonActive]}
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
    backgroundColor: colors.backgroundAlt,
    marginLeft: spacing.sm,
    marginTop: 2,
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
});

export default BriChatScreen;
