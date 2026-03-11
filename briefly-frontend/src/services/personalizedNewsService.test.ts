import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NewsCategoryPreference } from './preferencesService';

const serviceMocks = vi.hoisted(() => ({
  getNewsCategoryPreferences: vi.fn(),
  fetchJson: vi.fn(),
}));

vi.mock('./preferencesService', () => ({
  getNewsCategoryPreferences: serviceMocks.getNewsCategoryPreferences,
}));

vi.mock('./http', () => ({
  fetchJson: serviceMocks.fetchJson,
}));

import { fetchPersonalizedNewsSections } from './personalizedNewsService';

function createCategory(
  overrides: Partial<NewsCategoryPreference>
): NewsCategoryPreference {
  return {
    id: 'geopolitics',
    name: 'Geopolitics',
    subtitle: 'Policy and diplomacy',
    icon: 'globe-outline',
    image: 'https://example.com/image.jpg',
    quantity: 1,
    max: 5,
    sourceSubreddits: ['worldnews'],
    ...overrides,
  };
}

describe('personalizedNewsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds sectioned personalized items based on user category quantities', async () => {
    serviceMocks.getNewsCategoryPreferences.mockResolvedValue([
      createCategory({
        id: 'geopolitics',
        name: 'Geopolitics',
        quantity: 2,
        sourceSubreddits: ['worldnews'],
      }),
      createCategory({
        id: 'technology',
        name: 'Technology',
        icon: 'hardware-chip-outline',
        quantity: 1,
        sourceSubreddits: ['technology'],
      }),
    ]);

    serviceMocks.fetchJson
      .mockResolvedValueOnce({
        data: {
          children: [
            {
              data: {
                id: 'w1',
                title: 'Global summit restarts',
                selftext: 'Leaders resumed negotiations on new trade frameworks.',
                permalink: '/r/worldnews/comments/w1/global_summit_restarts/',
                subreddit: 'worldnews',
                score: 101,
                created_utc: 1700000000,
              },
            },
            {
              data: {
                id: 'w2',
                title: 'Energy policy update',
                selftext: 'Member states aligned on reserve and infrastructure timelines.',
                permalink: '/r/worldnews/comments/w2/energy_policy_update/',
                subreddit: 'worldnews',
                score: 90,
                created_utc: 1700000100,
              },
            },
          ],
        },
      })
      .mockResolvedValueOnce({
        data: {
          children: [
            {
              data: {
                id: 't1',
                title: 'AI chips cut inference costs',
                selftext: 'New edge hardware reduces compute requirements for production models.',
                permalink: '/r/technology/comments/t1/ai_chips/',
                subreddit: 'technology',
                score: 85,
                created_utc: 1700000300,
              },
            },
          ],
        },
      });

    const sections = await fetchPersonalizedNewsSections();

    expect(sections).toHaveLength(2);
    expect(sections[0].title).toBe('Geopolitics');
    expect(sections[0].items).toHaveLength(2);
    expect(sections[0].items[0].url).toContain('https://www.reddit.com/r/worldnews/comments/w1');
    expect(sections[1].title).toBe('Technology');
    expect(sections[1].items).toHaveLength(1);
    expect(sections[1].items[0].readMinutes).toBeGreaterThanOrEqual(2);
  });

  it('skips categories with zero quantity', async () => {
    serviceMocks.getNewsCategoryPreferences.mockResolvedValue([
      createCategory({
        id: 'geopolitics',
        quantity: 0,
      }),
      createCategory({
        id: 'technology',
        name: 'Technology',
        quantity: 1,
        sourceSubreddits: ['technology'],
      }),
    ]);

    serviceMocks.fetchJson.mockResolvedValue({
      data: {
        children: [
          {
            data: {
              id: 't1',
              title: 'Tech headline',
              selftext: '',
              permalink: '/r/technology/comments/t1/tech_headline/',
              subreddit: 'technology',
              score: 50,
              created_utc: 1700000000,
            },
          },
        ],
      },
    });

    const sections = await fetchPersonalizedNewsSections();

    expect(sections).toHaveLength(1);
    expect(sections[0].id).toBe('technology');
  });

  it('returns fallback cards when reddit source is unavailable', async () => {
    serviceMocks.getNewsCategoryPreferences.mockResolvedValue([
      createCategory({
        id: 'geopolitics',
        name: 'Geopolitics',
        quantity: 2,
      }),
    ]);
    serviceMocks.fetchJson.mockRejectedValue(new Error('network'));

    const sections = await fetchPersonalizedNewsSections();

    expect(sections).toHaveLength(1);
    expect(sections[0].items).toHaveLength(2);
    expect(sections[0].items.every((item) => item.source === 'fallback')).toBe(true);
  });
});
