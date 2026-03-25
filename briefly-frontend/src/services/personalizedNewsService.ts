import { fetchJson } from './http';
import {
  getNewsCategoryPreferences,
  type NewsCategoryPreference,
} from './preferencesService';

interface RedditListing {
  data?: {
    children?: Array<{
      data?: {
        id?: string;
        title?: string;
        selftext?: string;
        permalink?: string;
        subreddit?: string;
        score?: number;
        created_utc?: number;
      };
    }>;
  };
}

interface RedditPost {
  id: string;
  title: string;
  selftext: string;
  permalink?: string;
  subreddit: string;
  score: number;
  createdUtc: number;
}

export interface PersonalizedNewsItem {
  id: string;
  title: string;
  summary: string;
  readMinutes: number;
  url?: string;
  source: string;
}

export interface PersonalizedNewsSection {
  id: string;
  title: string;
  icon: string;
  items: PersonalizedNewsItem[];
}

const FALLBACK_NEWS_TEMPLATES: Record<
  string,
  Array<{ title: string; summary: string; readMinutes: number }>
> = {
  geopolitics: [
    {
      title: 'Diplomatic shifts across major regions',
      summary: 'Cross-border agreements are reshaping trade and security priorities this week.',
      readMinutes: 4,
    },
    {
      title: 'Security talks return to regional forums',
      summary: 'Delegations resumed high-level talks focused on defense, migration, and energy.',
      readMinutes: 3,
    },
    {
      title: 'Energy corridors remain policy focus',
      summary: 'Governments continue balancing supply stability with long-term transition goals.',
      readMinutes: 5,
    },
  ],
  technology: [
    {
      title: 'AI product launches accelerate',
      summary: 'New releases are focused on practical productivity gains and lower deployment costs.',
      readMinutes: 4,
    },
    {
      title: 'Cloud and chips drive next cycle',
      summary: 'Infrastructure updates are improving model throughput and reliability in production.',
      readMinutes: 5,
    },
  ],
  science: [
    {
      title: 'Research teams publish cross-field breakthroughs',
      summary: 'New findings connect physics, biology, and computing in practical experiments.',
      readMinutes: 4,
    },
  ],
  stoicism: [
    {
      title: 'Modern Stoic practices gain traction',
      summary: 'Writers and practitioners are translating Stoic ideas into practical routines for focus and resilience.',
      readMinutes: 4,
    },
    {
      title: 'Marcus Aurelius lessons reappear in leadership debates',
      summary: 'Recent essays connect Stoic self-command with decision-making under pressure.',
      readMinutes: 3,
    },
  ],
};
const PERSONALIZED_NEWS_TIMEOUT_MS = 4500;

function estimateReadMinutes(title: string, body: string): number {
  const words = `${title} ${body}`.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(2, Math.ceil(words / 120));
  return Math.min(8, minutes);
}

function summarizePost(body: string, subreddit: string): string {
  const normalized = body.replace(/\s+/g, ' ').trim();
  if (normalized.length === 0) {
    return `Top update from r/${subreddit}. Open for the full context.`;
  }
  if (normalized.length <= 120) {
    return normalized;
  }
  return `${normalized.slice(0, 117)}...`;
}

function normalizePost(entry: {
  data?: {
    id?: string;
    title?: string;
    selftext?: string;
    permalink?: string;
    subreddit?: string;
    score?: number;
    created_utc?: number;
  };
}): RedditPost | null {
  const data = entry?.data;
  if (!data || typeof data.id !== 'string' || typeof data.title !== 'string') {
    return null;
  }
  return {
    id: data.id,
    title: data.title.trim(),
    selftext: typeof data.selftext === 'string' ? data.selftext : '',
    permalink: typeof data.permalink === 'string' ? data.permalink : undefined,
    subreddit: typeof data.subreddit === 'string' ? data.subreddit : 'news',
    score: typeof data.score === 'number' ? data.score : 0,
    createdUtc: typeof data.created_utc === 'number' ? data.created_utc : 0,
  };
}

async function fetchSubredditTop(subreddit: string, limit: number): Promise<RedditPost[]> {
  const listing = await fetchJson<RedditListing>(
    `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/top.json?limit=${Math.max(
      5,
      limit
    )}&t=week`,
    undefined,
    PERSONALIZED_NEWS_TIMEOUT_MS
  );
  return (listing.data?.children ?? [])
    .map((entry) => normalizePost(entry))
    .filter((post): post is RedditPost => Boolean(post));
}

function buildFallbackItems(
  category: NewsCategoryPreference,
  quantity: number
): PersonalizedNewsItem[] {
  const templates =
    FALLBACK_NEWS_TEMPLATES[category.id] ??
    [
      {
        title: `${category.name} updates are syncing`,
        summary: `Live ${category.name.toLowerCase()} sources are temporarily unavailable.`,
        readMinutes: 3,
      },
    ];

  return Array.from({ length: quantity }).map((_, index) => {
    const template = templates[index % templates.length];
    return {
      id: `${category.id}-fallback-${index + 1}`,
      title: template.title,
      summary: template.summary,
      readMinutes: template.readMinutes,
      source: 'fallback',
    };
  });
}

async function fetchCategoryItems(
  category: NewsCategoryPreference
): Promise<PersonalizedNewsItem[]> {
  const quantity = Math.max(0, Math.min(category.max, Math.round(category.quantity)));
  if (quantity === 0) {
    return [];
  }

  const subreddits =
    category.sourceSubreddits.length > 0 ? category.sourceSubreddits : ['worldnews'];
  const attempts = await Promise.allSettled(
    subreddits.map((subreddit) => fetchSubredditTop(subreddit, quantity * 3))
  );

  const merged = attempts
    .flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
    .sort((a, b) => {
      const scoreDelta = b.score - a.score;
      return scoreDelta !== 0 ? scoreDelta : b.createdUtc - a.createdUtc;
    });

  const unique = new Map<string, RedditPost>();
  merged.forEach((post) => {
    if (!unique.has(post.id)) {
      unique.set(post.id, post);
    }
  });

  const items = Array.from(unique.values())
    .slice(0, quantity)
    .map((post) => ({
      id: post.id,
      title: post.title,
      summary: summarizePost(post.selftext, post.subreddit),
      readMinutes: estimateReadMinutes(post.title, post.selftext),
      url: post.permalink ? `https://www.reddit.com${post.permalink}` : undefined,
      source: `r/${post.subreddit}`,
    }));

  if (items.length > 0) {
    return items;
  }
  return buildFallbackItems(category, quantity);
}

export async function fetchPersonalizedNewsSections(
  preferences?: NewsCategoryPreference[]
): Promise<PersonalizedNewsSection[]> {
  const resolvedPreferences = preferences ?? (await getNewsCategoryPreferences());
  const enabled = resolvedPreferences.filter((category) => category.quantity > 0);
  if (enabled.length === 0) {
    return [];
  }

  const sections = await Promise.all(
    enabled.map(async (category) => {
      try {
        return {
          id: category.id,
          title: category.name,
          icon: category.icon,
          items: await fetchCategoryItems(category),
        };
      } catch {
        console.warn(`Failed to fetch category: ${category.id}`);
        return { id: category.id, title: category.name, icon: category.icon, items: [] };
      }
    })
  );

  return sections.filter((section) => section.items.length > 0);
}
