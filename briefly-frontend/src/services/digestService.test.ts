import { beforeEach, describe, expect, it, vi } from 'vitest';

const serviceMocks = vi.hoisted(() => ({
  fetchJson: vi.fn(),
  getNewsCategoryPreferences: vi.fn(),
  getQuoteFactPreferences: vi.fn(),
}));

vi.mock('./http', () => ({
  fetchJson: serviceMocks.fetchJson,
}));

vi.mock('./preferencesService', () => ({
  getNewsCategoryPreferences: serviceMocks.getNewsCategoryPreferences,
  getQuoteFactPreferences: serviceMocks.getQuoteFactPreferences,
}));

import { fetchDigestSignals } from './digestService';

function buildListing(title: string, selftext: string, permalink: string, subreddit: string) {
  return {
    data: {
      children: [
        {
          data: {
            id: `${subreddit}-${title}`,
            title,
            selftext,
            permalink,
            subreddit_name_prefixed: `r/${subreddit}`,
          },
        },
      ],
    },
  };
}

describe('digestService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    serviceMocks.getNewsCategoryPreferences.mockResolvedValue([
      {
        id: 'geopolitics',
        name: 'Geopolitics',
        subtitle: 'Diplomacy and statecraft',
        icon: 'globe-outline',
        image: '',
        quantity: 3,
        max: 5,
        sourceSubreddits: ['geopolitics'],
      },
      {
        id: 'technology',
        name: 'Technology',
        subtitle: 'AI and product innovation',
        icon: 'hardware-chip-outline',
        image: '',
        quantity: 2,
        max: 5,
        sourceSubreddits: ['technology'],
      },
      {
        id: 'science',
        name: 'Science',
        subtitle: 'Research breakthroughs',
        icon: 'flask-outline',
        image: '',
        quantity: 1,
        max: 5,
        sourceSubreddits: ['science'],
      },
      {
        id: 'stoicism',
        name: 'Stoicism',
        subtitle: 'Classical wisdom',
        icon: 'book-outline',
        image: '',
        quantity: 1,
        max: 5,
        sourceSubreddits: ['Stoicism'],
      },
    ]);
    serviceMocks.getQuoteFactPreferences.mockResolvedValue({
      quoteCategories: ['Stoicism'],
      factCategories: [],
      quotesPerDay: 1,
      factsPerDay: 1,
    });
  });

  it('uses active user categories and boosts stoicism when it is a chosen quote category', async () => {
    serviceMocks.fetchJson.mockImplementation(async (url: string) => {
      if (url.includes('/r/geopolitics/top')) {
        return buildListing(
          'Global diplomacy update',
          'A geopolitical summary.',
          '/r/geopolitics/1',
          'geopolitics'
        );
      }
      if (url.includes('/r/technology/top')) {
        return buildListing(
          'AI product launch',
          'A technology summary.',
          '/r/technology/2',
          'technology'
        );
      }
      if (url.includes('/r/Stoicism/top')) {
        return buildListing(
          'Stoic practice for modern life',
          'A stoicism summary.',
          '/r/Stoicism/3',
          'Stoicism'
        );
      }
      return { data: { children: [] } };
    });

    const signals = await fetchDigestSignals('Digest');

    expect(signals).toHaveLength(3);
    expect(signals.map((item) => item.title)).toEqual([
      'Global diplomacy update',
      'AI product launch',
      'Stoic practice for modern life',
    ]);
    expect(signals[2]?.icon).toBe('🏛️');
  });
});
