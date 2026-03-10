import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';

const BRI_CONVERSATIONS_KEY = 'briefly.bri.conversations.v1';

export interface BriChatMessage {
  id: string;
  sender: 'bri' | 'user';
  text: string;
  time: string;
}

export interface BriConversation {
  id: string;
  title: string;
  messages: BriChatMessage[];
  updatedAt: string;
}

export interface BriConversationStore {
  activeConversationId: string;
  conversations: BriConversation[];
}

function normalizeMessage(raw: unknown): BriChatMessage | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const message = raw as Partial<BriChatMessage>;
  if (
    typeof message.id !== 'string' ||
    (message.sender !== 'bri' && message.sender !== 'user') ||
    typeof message.text !== 'string' ||
    typeof message.time !== 'string'
  ) {
    return null;
  }
  return {
    id: message.id,
    sender: message.sender,
    text: message.text,
    time: message.time,
  };
}

function normalizeConversation(raw: unknown): BriConversation | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const candidate = raw as Partial<BriConversation>;
  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.title !== 'string' ||
    typeof candidate.updatedAt !== 'string' ||
    !Array.isArray(candidate.messages)
  ) {
    return null;
  }
  return {
    id: candidate.id,
    title: candidate.title,
    updatedAt: candidate.updatedAt,
    messages: candidate.messages
      .map((message) => normalizeMessage(message))
      .filter((message): message is BriChatMessage => Boolean(message)),
  };
}

function normalizeStore(raw: unknown): BriConversationStore | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const store = raw as Partial<BriConversationStore>;
  if (typeof store.activeConversationId !== 'string' || !Array.isArray(store.conversations)) {
    return null;
  }

  const conversations = store.conversations
    .map((conversation) => normalizeConversation(conversation))
    .filter((conversation): conversation is BriConversation => Boolean(conversation));

  if (conversations.length === 0) {
    return null;
  }

  const activeExists = conversations.some((conversation) => conversation.id === store.activeConversationId);
  return {
    activeConversationId: activeExists ? store.activeConversationId : conversations[0].id,
    conversations,
  };
}

export function buildNewConversation(initialMessage: BriChatMessage): BriConversation {
  const now = new Date().toISOString();
  return {
    id: `bri-convo-${Date.now()}`,
    title: 'New Chat',
    messages: [initialMessage],
    updatedAt: now,
  };
}

export async function getBriConversationStore(
  initialMessage: BriChatMessage
): Promise<BriConversationStore> {
  const raw = await storageGetItem(BRI_CONVERSATIONS_KEY);
  if (!raw) {
    const seed = buildNewConversation(initialMessage);
    const store: BriConversationStore = {
      activeConversationId: seed.id,
      conversations: [seed],
    };
    await storageSetItem(BRI_CONVERSATIONS_KEY, JSON.stringify(store));
    return store;
  }

  try {
    const normalized = normalizeStore(JSON.parse(raw));
    if (normalized) {
      return normalized;
    }
  } catch {
    // Re-seed below.
  }

  const seed = buildNewConversation(initialMessage);
  const store: BriConversationStore = {
    activeConversationId: seed.id,
    conversations: [seed],
  };
  await storageSetItem(BRI_CONVERSATIONS_KEY, JSON.stringify(store));
  return store;
}

export async function saveBriConversationStore(store: BriConversationStore): Promise<void> {
  await storageSetItem(BRI_CONVERSATIONS_KEY, JSON.stringify(store));
}

export async function clearBriConversationStore(): Promise<void> {
  await storageRemoveItem(BRI_CONVERSATIONS_KEY);
}
