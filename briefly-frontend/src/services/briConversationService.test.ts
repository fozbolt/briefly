import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  buildNewConversation,
  clearBriConversationStore,
  getBriConversationStore,
  saveBriConversationStore,
} from './briConversationService';
import {
  resetStorageAdapterForTests,
  setStorageAdapterForTests,
} from './storage';

function createMemoryAdapter() {
  const map = new Map<string, string>();
  return {
    getItem: async (key: string) => map.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: async (key: string) => {
      map.delete(key);
    },
  };
}

const INITIAL_MESSAGE = {
  id: 'm1',
  sender: 'bri' as const,
  text: 'Hello from Bri',
  time: 'Just now',
};

describe('briConversationService', () => {
  beforeEach(async () => {
    setStorageAdapterForTests(createMemoryAdapter());
    await clearBriConversationStore();
  });

  afterEach(() => {
    resetStorageAdapterForTests();
  });

  it('seeds store with an initial conversation', async () => {
    const store = await getBriConversationStore(INITIAL_MESSAGE);
    expect(store.conversations).toHaveLength(1);
    expect(store.conversations[0].messages[0]?.text).toBe('Hello from Bri');
  });

  it('persists updated active conversation selection', async () => {
    const seeded = await getBriConversationStore(INITIAL_MESSAGE);
    const second = buildNewConversation(INITIAL_MESSAGE);
    const updated = {
      activeConversationId: second.id,
      conversations: [second, ...seeded.conversations],
    };

    await saveBriConversationStore(updated);
    const reloaded = await getBriConversationStore(INITIAL_MESSAGE);
    expect(reloaded.activeConversationId).toBe(second.id);
    expect(reloaded.conversations).toHaveLength(2);
  });

  it('prunes conversations older than 30 days', async () => {
    const seeded = await getBriConversationStore(INITIAL_MESSAGE);
    const now = new Date();
    const oldDate = new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000).toISOString();

    const oldConversation = {
      ...buildNewConversation(INITIAL_MESSAGE),
      id: 'old-convo',
      updatedAt: oldDate,
    };

    await saveBriConversationStore({
      activeConversationId: oldConversation.id,
      conversations: [oldConversation, ...seeded.conversations],
    });

    const reloaded = await getBriConversationStore(INITIAL_MESSAGE);
    expect(reloaded.conversations.some((conversation) => conversation.id === 'old-convo')).toBe(false);
    expect(reloaded.conversations.length).toBe(1);
  });
});
