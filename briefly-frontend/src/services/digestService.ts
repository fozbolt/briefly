import { fetchJson } from './http';
import {
  getNewsCategoryPreferences,
  getQuoteFactPreferences,
  type NewsCategoryPreference,
} from './preferencesService';
const DIGEST_FETCH_TIMEOUT_MS = 4500;

interface RedditListing {
  data?: {
    children?: Array<{
      data?: {
        id?: string;
        title?: string;
        selftext?: string;
        permalink?: string;
        author?: string;
        created_utc?: number;
        subreddit_name_prefixed?: string;
      };
    }>;
  };
}

export interface DigestSignal {
  id: string;
  title: string;
  description: string;
  icon: string;
  url?: string;
}

export interface SocialSignal {
  id: string;
  text: string;
  author: string;
  time: string;
  url?: string;
}

function toRelativeTime(epochSec?: number): string {
  if (!epochSec) {
    return 'now';
  }
  const elapsedSec = Math.max(0, Math.floor(Date.now() / 1000) - epochSec);
  const elapsedHours = Math.floor(elapsedSec / 3600);
  if (elapsedHours < 1) {
    return `${Math.max(1, Math.floor(elapsedSec / 60))}m ago`;
  }
  if (elapsedHours < 24) {
    return `${elapsedHours}h ago`;
  }
  const elapsedDays = Math.floor(elapsedHours / 24);
  return `${elapsedDays}d ago`;
}

function emojiForSubreddit(name: string): string {
  const value = name.toLowerCase();
  if (value.includes('finance') || value.includes('stocks') || value.includes('invest')) return '💹';
  if (value.includes('technology') || value.includes('programming')) return '💻';
  if (value.includes('science')) return '🧪';
  if (value.includes('stoicism') || value.includes('philosophy')) return '🏛️';
  if (value.includes('worldnews')) return '🌍';
  return '📰';
}

async function fetchRedditFeed(path: string): Promise<RedditListing> {
  return fetchJson<RedditListing>(
    `https://www.reddit.com/${path}.json?limit=15&t=day`,
    undefined,
    DIGEST_FETCH_TIMEOUT_MS
  );
}

function summarizeSignal(body: string | undefined): string {
  const normalized = body?.replace(/\s+/g, ' ').trim() ?? '';
  if (!normalized) {
    return 'Open to read the full brief.';
  }
  return normalized.slice(0, 140);
}

function mapListingToSignals(
  listing: RedditListing,
  fallbackIcon: string,
  prefixId: string
): DigestSignal[] {
  return (listing.data?.children ?? [])
    .map((entry) => entry.data)
    .filter((data): data is NonNullable<typeof data> => Boolean(data?.id && data?.title))
    .slice(0, 3)
    .map((item, index) => ({
      id: item.id ?? `${prefixId}-${index}`,
      title: item.title ?? 'Headline',
      description: summarizeSignal(item.selftext),
      icon: fallbackIcon || emojiForSubreddit(item.subreddit_name_prefixed ?? ''),
      url: item.permalink ? `https://www.reddit.com${item.permalink}` : undefined,
    }));
}

async function fetchCategorySignals(
  category: NewsCategoryPreference
): Promise<DigestSignal[]> {
  const subreddits =
    category.sourceSubreddits.length > 0 ? category.sourceSubreddits.slice(0, 2) : ['worldnews'];
  const listings = await Promise.allSettled(
    subreddits.map((subreddit) => fetchRedditFeed(`r/${subreddit}/top`))
  );

  const merged = listings.flatMap((result, batchIndex) =>
    result.status === 'fulfilled'
      ? mapListingToSignals(
          result.value,
          emojiForSubreddit(subreddits[batchIndex] ?? category.name),
          `${category.id}-${batchIndex}`
        )
      : []
  );

  const deduped = new Map<string, DigestSignal>();
  merged.forEach((item) => {
    const key = item.title.trim().toLowerCase();
    if (!deduped.has(key)) {
      deduped.set(key, item);
    }
  });

  return Array.from(deduped.values()).slice(0, Math.max(1, Math.min(2, category.quantity)));
}

async function fetchPreferenceDrivenNewsSignals(
  categories?: NewsCategoryPreference[]
): Promise<DigestSignal[]> {
  const [resolvedPreferences, quoteFactPreferences] = await Promise.all([
    categories ? Promise.resolve(categories) : getNewsCategoryPreferences().catch(() => []),
    getQuoteFactPreferences().catch(() => ({
      quoteCategories: [],
      factCategories: [],
      quotesPerDay: 1,
      factsPerDay: 1,
    })),
  ]);
  const boostedCategoryIds = new Set(
    [...quoteFactPreferences.quoteCategories, ...quoteFactPreferences.factCategories]
      .map((item) => item.trim().toLowerCase())
  );
  const activeCategories = resolvedPreferences
    .filter((item) => item.quantity > 0)
    .sort((left, right) => {
      const leftScore =
        left.quantity * 10 +
        (boostedCategoryIds.has(left.id) || boostedCategoryIds.has(left.name.toLowerCase()) ? 7 : 0);
      const rightScore =
        right.quantity * 10 +
        (boostedCategoryIds.has(right.id) || boostedCategoryIds.has(right.name.toLowerCase()) ? 7 : 0);
      if (leftScore !== rightScore) {
        return rightScore - leftScore;
      }
      return left.name.localeCompare(right.name);
    })
    .slice(0, 3);

  if (activeCategories.length === 0) {
    return [];
  }

  const batches = await Promise.all(activeCategories.map((category) => fetchCategorySignals(category)));
  const interleaved: DigestSignal[] = [];
  let cursor = 0;

  while (interleaved.length < 3) {
    let addedAtThisDepth = false;
    for (const batch of batches) {
      const candidate = batch[cursor];
      if (!candidate) {
        continue;
      }
      interleaved.push(candidate);
      addedAtThisDepth = true;
      if (interleaved.length >= 3) {
        break;
      }
    }
    if (!addedAtThisDepth) {
      break;
    }
    cursor += 1;
  }

  return interleaved.slice(0, 3);
}

export async function fetchDigestSignals(
  tab: 'Digest' | 'News' | 'Finance' | 'Social apps',
  categories?: NewsCategoryPreference[]
): Promise<DigestSignal[]> {
  try {
    if (tab === 'Digest' || tab === 'News') {
      const preferenceSignals = await fetchPreferenceDrivenNewsSignals(categories);
      if (preferenceSignals.length > 0) {
        return preferenceSignals;
      }
    }

    const targetSubreddit =
      tab === 'Finance'
        ? 'r/stocks/top'
        : tab === 'Social apps'
          ? 'r/socialmedia/top'
          : 'r/worldnews/top';

    const listing = await fetchRedditFeed(targetSubreddit);
    const mapped = mapListingToSignals(listing, '', targetSubreddit);
    if (mapped.length > 0) {
      return mapped.slice(0, 3);
    }
  } catch {
    // fall back
  }

  return [
    {
      id: 'fallback-1',
      title: 'Live feeds are currently unavailable',
      description: 'Pull to refresh in a moment to fetch fresh stories.',
      icon: '🛰️',
    },
  ];
}

export async function fetchSocialPulse(): Promise<{
  twitter: SocialSignal;
  linkedin: SocialSignal;
  twitterItems: SocialSignal[];
  linkedinItems: SocialSignal[];
}> {
  try {
    const [twitterListing, linkedinListing] = await Promise.all([
      fetchRedditFeed('r/technology/top'),
      fetchRedditFeed('r/business/top'),
    ]);

    const mapSocialItems = (
      listing: RedditListing,
      fallbackAuthor: string,
      fallbackText: string,
      prefix: string
    ): SocialSignal[] => {
      const children = (listing.data?.children ?? [])
        .map((entry) => entry.data)
        .filter((item): item is NonNullable<typeof item> => Boolean(item?.id && item?.title))
        .slice(0, 5)
        .map((item, index) => ({
          id: item.id ?? `${prefix}-${index}`,
          text: `"${item.title ?? fallbackText}"`,
          author: `u/${item.author ?? fallbackAuthor}`,
          time: toRelativeTime(item.created_utc),
          url: item.permalink ? `https://www.reddit.com${item.permalink}` : undefined,
        }));

      if (children.length > 0) {
        return children;
      }

      return [
        {
          id: `${prefix}-fallback`,
          text: fallbackText,
          author: fallbackAuthor,
          time: 'now',
        },
      ];
    };

    const twitterItems = mapSocialItems(
      twitterListing,
      '@briefly',
      '"Social feeds are syncing. Pull refresh to update."',
      'twitter'
    );
    const linkedinItems = mapSocialItems(
      linkedinListing,
      'Briefly Team',
      '"Business feeds are syncing. Pull refresh to update."',
      'linkedin'
    );

    return {
      twitter: twitterItems[0],
      linkedin: linkedinItems[0],
      twitterItems,
      linkedinItems,
    };
  } catch {
    return {
      twitter: {
        id: 'twitter-fallback',
        text: '"Community stream is temporarily unavailable."',
        author: '@briefly',
        time: 'now',
      },
      linkedin: {
        id: 'linkedin-fallback',
        text: '"Business stream is temporarily unavailable."',
        author: 'Briefly Team',
        time: 'now',
      },
      twitterItems: [
        {
          id: 'twitter-fallback',
          text: '"Community stream is temporarily unavailable."',
          author: '@briefly',
          time: 'now',
        },
      ],
      linkedinItems: [
        {
          id: 'linkedin-fallback',
          text: '"Business stream is temporarily unavailable."',
          author: 'Briefly Team',
          time: 'now',
        },
      ],
    };
  }
}

export async function fetchRecommendations(): Promise<
  Array<{ id: string; title: string; subtitle: string; interest: string; url?: string }>
> {
  try {
    const listing = await fetchRedditFeed('r/Futurology/top');
    return (listing.data?.children ?? [])
      .map((entry) => entry.data)
      .filter((data): data is NonNullable<typeof data> => Boolean(data?.id && data?.title))
      .slice(0, 3)
      .map((item, index) => ({
        id: item.id ?? `rec-${index}`,
        title: item.title ?? 'Recommendation',
        subtitle: (item.selftext ?? 'Tap to open full recommendation.').slice(0, 90),
        interest: index === 0 ? 'FUTURE TECH' : index === 1 ? 'ECONOMY' : 'SCIENCE',
        url: item.permalink ? `https://www.reddit.com${item.permalink}` : undefined,
      }));
  } catch {
    return [
      {
        id: 'rec-fallback',
        title: 'Recommendations will refresh on next sync',
        subtitle: 'No live recommendation source was reachable right now.',
        interest: 'SYSTEM',
        url: 'https://www.reddit.com/r/Futurology/',
      },
    ];
  }
}
