import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, FlatList, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { mockChatMessages, mockChatSuggestions, mockUser } from '../../data/mockData';

interface BriChatScreenProps {
  navigation: any;
}

export const BriChatScreen: React.FC<BriChatScreenProps> = ({ navigation }) => {
  const [messageText, setMessageText] = useState('');

  const renderBriAvatar = () => (
    <View style={styles.briAvatar}>
      <Ionicons name="sparkles" size={18} color={colors.primary} />
    </View>
  );

  const renderUserAvatar = () => (
    <Image source={{ uri: mockUser.avatar }} style={styles.userAvatar} />
  );

  const renderMessage = (message: typeof mockChatMessages[0]) => {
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
      {/* Header */}
      <View style={styles.topBar}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Ionicons name="sparkles" size={20} color={colors.primary} />
          </View>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerTitle}>Bri</Text>
            <View style={styles.headerStatusRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.headerSubtitle}>Always here to help</Text>
            </View>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.topBarButton}>
            <Ionicons name="time-outline" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.topBarButton}>
            <Ionicons name="ellipsis-vertical" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {/* Chat Messages */}
        <ScrollView
          style={styles.chatScrollView}
          contentContainerStyle={styles.chatScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {mockChatMessages.map((message) => renderMessage(message))}

          {/* Suggestion Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionsContent}
            style={styles.suggestionsScroll}
          >
            {mockChatSuggestions.map((suggestion, index) => (
              <TouchableOpacity key={index} style={styles.suggestionChip}>
                <Text style={styles.suggestionChipText}>{suggestion}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </ScrollView>

        {/* Input Bar */}
        <SafeAreaView edges={['bottom']} style={styles.inputBarSafe}>
          <View style={styles.inputBar}>
            <TouchableOpacity style={styles.attachButton}>
              <Ionicons name="attach" size={22} color={colors.textMuted} />
            </TouchableOpacity>
            <TextInput
              style={styles.textInput}
              placeholder="Ask Bri anything about your dige..."
              placeholderTextColor={colors.textMuted}
              value={messageText}
              onChangeText={setMessageText}
              multiline={false}
            />
            <TouchableOpacity style={styles.sendButton}>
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topBarButton: {
    padding: spacing.sm,
    marginLeft: spacing.xs,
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
  attachButton: {
    padding: spacing.sm,
    marginRight: spacing.xs,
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
});

export default BriChatScreen;
