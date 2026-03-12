import { fetchJson } from './http';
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
  text: string;
  author: string;
  time: string;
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

export async function fetchDigestSignals(
  tab: 'Digest' | 'News' | 'Finance' | 'Social apps'
): Promise<DigestSignal[]> {
  const targetSubreddit =
    tab === 'Finance'
      ? 'r/stocks/top'
      : tab === 'Social apps'
      ? 'r/socialmedia/top'
      : tab === 'News'
      ? 'r/worldnews/top'
      : 'r/worldnews/top';

  try {
    const listing = await fetchRedditFeed(targetSubreddit);
    const mapped = (listing.data?.children ?? [])
      .map((entry) => entry.data)
      .filter((data): data is NonNullable<typeof data> => Boolean(data?.id && data?.title))
      .slice(0, 3)
      .map((item) => ({
        id: item.id ?? String(Math.random()),
        title: item.title ?? 'Headline',
        description: (item.selftext ?? 'Open to read the full brief.').slice(0, 140),
        icon: emojiForSubreddit(item.subreddit_name_prefixed ?? ''),
        url: item.permalink ? `https://www.reddit.com${item.permalink}` : undefined,
      }));

    if (mapped.length) {
      return mapped;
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
}> {
  try {
    const [twitterListing, linkedinListing] = await Promise.all([
      fetchRedditFeed('r/technology/top'),
      fetchRedditFeed('r/business/top'),
    ]);

    const twitterTop = twitterListing.data?.children?.[0]?.data;
    const linkedinTop = linkedinListing.data?.children?.[0]?.data;

    return {
      twitter: {
        text: `"${twitterTop?.title ?? 'No social update yet'}"`,
        author: `u/${twitterTop?.author ?? 'briefly'}`,
        time: toRelativeTime(twitterTop?.created_utc),
      },
      linkedin: {
        text: `"${linkedinTop?.title ?? 'No business update yet'}"`,
        author: `u/${linkedinTop?.author ?? 'briefly'}`,
        time: toRelativeTime(linkedinTop?.created_utc),
      },
    };
  } catch {
    return {
      twitter: {
        text: '"Community stream is temporarily unavailable."',
        author: '@briefly',
        time: 'now',
      },
      linkedin: {
        text: '"Business stream is temporarily unavailable."',
        author: 'Briefly Team',
        time: 'now',
      },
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
