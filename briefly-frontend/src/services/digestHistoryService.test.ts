import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  generateRecommendedForUserByCategory,
  generateRecommendedForUser,
  getDigestHistory,
  trackDigestEvent,
} from './digestHistoryService';
import { resetStorageAdapterForTests, setStorageAdapterForTests } from './storage';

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

describe('digestHistoryService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setStorageAdapterForTests(createMemoryAdapter());
  });

  afterEach(() => {
    resetStorageAdapterForTests();
  });

  it('stores digest events and returns user-scoped history', async () => {
    await trackDigestEvent('u1', {
      type: 'open',
      section: 'three-things',
      itemId: 'signal:1',
      title: 'Signal',
      topic: 'news',
    });

    const userHistory = await getDigestHistory('u1');
    const otherHistory = await getDigestHistory('u2');

    expect(userHistory).toHaveLength(1);
    expect(userHistory[0]?.itemId).toBe('signal:1');
    expect(otherHistory).toHaveLength(0);
  });

  it('keeps only last 30 days of history', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-31T10:00:00.000Z'));

    await trackDigestEvent('u1', {
      type: 'open',
      section: 'recommendations',
      itemId: 'old',
      title: 'Old event',
      topic: 'news',
    });

    vi.setSystemTime(new Date('2026-05-05T10:00:00.000Z'));
    await trackDigestEvent('u1', {
      type: 'open',
      section: 'recommendations',
      itemId: 'new',
      title: 'New event',
      topic: 'science',
    });

    const history = await getDigestHistory('u1');
    expect(history).toHaveLength(1);
    expect(history[0]?.itemId).toBe('new');
    vi.useRealTimers();
  });

  it('uses heuristic recommendations when LLM call fails', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;

    await trackDigestEvent('u1', {
      type: 'open',
      section: 'three-things',
      itemId: 'a',
      title: 'AI policy update',
      topic: 'technology',
    });

    const recommendations = await generateRecommendedForUser(
      'u1',
      [
        {
          id: 'c1',
          title: 'Technology outlook',
          subtitle: 'Chip and AI updates',
          interest: 'TECHNOLOGY',
          url: 'https://example.com/tech',
        },
        {
          id: 'c2',
          title: 'Macro markets',
          subtitle: 'Rates and bonds',
          interest: 'FINANCE',
          url: 'https://example.com/fin',
        },
      ],
      []
    );

    expect(recommendations.length).toBeGreaterThan(0);
    expect(recommendations[0]?.id).toBe('c1');
  });

  it('builds category-first recommendations with fallback when category LLM fails', async () => {
    const jsonResponse = (data: unknown) =>
      new Response(JSON.stringify(data), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });

    global.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        text: async () => '',
      })
      .mockResolvedValueOnce(
        jsonResponse({
          data: {
            children: [
              {
                data: {
                  id: 'a1',
                  title: 'AI chip breakthrough',
                  selftext: 'New hardware line improved inference',
                  permalink: '/r/technology/comments/a1',
                },
              },
            ],
          },
        })
      )
      .mockResolvedValueOnce({
        ok: true,
        text: async () =>
          '[{"candidateId":"cat:technology:a1","interest":"TECH","reason":"Matches your recent tech opens"}]',
      }) as unknown as typeof fetch;

    await trackDigestEvent('u1', {
      type: 'open',
      section: 'three-things',
      itemId: 'signal:1',
      title: 'AI startup news',
      topic: 'technology',
    });

    const recommendations = await generateRecommendedForUserByCategory(
      'u1',
      [
        {
          id: 'technology',
          name: 'Technology',
          subtitle: 'AI and software',
          icon: 'chip',
          image: '',
          quantity: 2,
          max: 5,
          sourceSubreddits: ['technology'],
        },
      ],
      []
    );

    expect(recommendations.length).toBeGreaterThan(0);
    expect(recommendations[0]?.title).toContain('AI chip');
  });

  it('diversifies recommendations across active categories when history is sparse', async () => {
    const jsonResponse = (data: unknown) =>
      new Response(JSON.stringify(data), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });

    global.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        text: async () => '',
      })
      .mockResolvedValueOnce(
        jsonResponse({
          data: {
            children: [
              {
                data: {
                  id: 'g1',
                  title: 'Diplomatic summit opens',
                  selftext: 'Policy leaders meet this week.',
                  permalink: '/r/worldnews/comments/g1',
                  subreddit: 'worldnews',
                },
              },
            ],
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          data: {
            children: [
              {
                data: {
                  id: 't1',
                  title: 'AI chip roadmap expands',
                  selftext: 'New hardware systems are shipping.',
                  permalink: '/r/technology/comments/t1',
                  subreddit: 'technology',
                },
              },
            ],
          },
        })
      )
      .mockResolvedValueOnce({
        ok: false,
        text: async () => '',
      }) as unknown as typeof fetch;

    const recommendations = await generateRecommendedForUserByCategory(
      'u1',
      [
        {
          id: 'geopolitics',
          name: 'Geopolitics',
          subtitle: 'Diplomacy and policy',
          icon: 'globe',
          image: '',
          quantity: 3,
          max: 5,
          sourceSubreddits: ['worldnews'],
        },
        {
          id: 'technology',
          name: 'Technology',
          subtitle: 'AI and products',
          icon: 'chip',
          image: '',
          quantity: 2,
          max: 5,
          sourceSubreddits: ['technology'],
        },
      ],
      []
    );

    expect(recommendations).toHaveLength(2);
    expect(new Set(recommendations.map((item) => item.interest.split('·')[0].trim())).size).toBe(2);
  });
});
