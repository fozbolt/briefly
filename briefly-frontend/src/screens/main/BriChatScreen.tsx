import React, { useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { mockUser } from '../../data/mockData';
import { sendBriMessage, type ChatTurn } from '../../services/chatService';

interface BriChatScreenProps {
  navigation: any;
}

interface ChatMessage {
  id: string;
  sender: 'bri' | 'user';
  text: string;
  time: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    sender: 'bri',
    text: "I'm connected. Ask me anything: coding, writing, planning, research, daily decisions, or digest topics.",
    time: 'Just now',
  },
];

const QUICK_SUGGESTIONS = [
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

export const BriChatScreen: React.FC<BriChatScreenProps> = () => {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);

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
    if (!trimmed || isSending) {
      return;
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      time: getTimeLabel(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setMessageText('');
    setIsSending(true);

    try {
      const history: ChatTurn[] = messages.map((item) => ({
        role: item.sender === 'user' ? 'user' : 'assistant',
        content: item.text,
      }));
      const reply = await sendBriMessage(trimmed, history);
      const briMessage: ChatMessage = {
        id: `bri-${Date.now()}`,
        sender: 'bri',
        text: reply,
        time: getTimeLabel(),
      };
      setMessages((prev) => [...prev, briMessage]);
    } finally {
      setIsSending(false);
    }
  };

  const renderMessage = (message: ChatMessage) => {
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
      </View>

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

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionsContent}
            style={styles.suggestionsScroll}
          >
            {QUICK_SUGGESTIONS.map((suggestion) => (
              <TouchableOpacity
                key={suggestion}
                style={styles.suggestionChip}
                onPress={() => sendMessage(suggestion)}
              >
                <Text style={styles.suggestionChipText}>{suggestion}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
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
  sendButtonDisabled: {
    opacity: 0.6,
  },
});

export default BriChatScreen;
