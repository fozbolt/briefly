import { focusSections } from '../data/onboardingData';
import type { Book, CareerTip } from '../types';
import { fetchJson } from './http';
import {
  getFocusAreaSelections,
  type FocusAreaSelections,
} from './preferencesService';
const LEARNING_FETCH_TIMEOUT_MS = 4500;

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
      };
    }>;
  };
}

interface RedditPost {
  title: string;
  selftext: string;
  permalink?: string;
  subreddit: string;
  score: number;
}

interface FocusTopic {
  sectionId: 'knowledge' | 'career';
  areaId: string;
  areaName: string;
  areaImage: string;
  topicLabel: string;
  subreddits: string[];
}

export interface FocusDrivenContent {
  book: Book;
  careerTip: CareerTip;
}

const DEFAULT_BOOK: Book = {
  title: 'Daily learning spotlight is warming up',
  readTime: '4 min read summary',
  image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=200&h=300&fit=crop',
  sourceUrl: 'https://www.reddit.com/r/todayilearned/',
};

const DEFAULT_CAREER_TIP: CareerTip = {
  title: 'Career insights are syncing from your selected focus areas',
  readTime: '3 minutes to read',
  tag: 'PRO TIP',
  sourceUrl: 'https://www.reddit.com/r/productivity/',
};

const AREA_SUBREDDITS: Record<string, string[]> = {
  books: ['books', 'nonfictionbooks', 'todayilearned'],
  'micro-learning': ['todayilearned', 'explainlikeimfive', 'futurology'],
  languages: ['languagelearning', 'linguistics', 'EnglishLearning'],
  'critical-thinking': ['philosophy', 'psychology', 'skeptic'],
  'job-growth': ['careerguidance', 'jobs', 'entrepreneur'],
  execution: ['productivity', 'GetDisciplined', 'organization'],
  communication: ['publicspeaking', 'writing', 'communication'],
  founder: ['startups', 'smallbusiness', 'entrepreneur'],
};

const SUBCATEGORY_SUBREDDIT_OVERRIDES: Record<string, string[]> = {
  'books-business': ['business', 'nonfictionbooks'],
  'books-psychology': ['psychology', 'science'],
  'books-history': ['history', 'AskHistorians'],
  'books-science': ['science', 'space'],
  'micro-5min': ['todayilearned'],
  'micro-case': ['business', 'entrepreneur'],
  'micro-vocab': ['languagelearning'],
  'micro-trends': ['futurology', 'technology'],
  'lang-english': ['EnglishLearning'],
  'lang-spanish': ['Spanish'],
  'lang-german': ['German'],
  'lang-business': ['writing', 'communication'],
  'ct-logic': ['philosophy', 'math'],
  'ct-argument': ['philosophy', 'changemyview'],
  'ct-decision': ['productivity', 'psychology'],
  'ct-bias': ['psychology', 'science'],
  'job-growth-promo': ['careerguidance', 'jobs'],
  'job-growth-leadership': ['leadership', 'management'],
  'job-growth-networking': ['careerguidance', 'entrepreneur'],
  'job-growth-negotiation': ['careerguidance', 'personalfinance'],
  'execution-priority': ['productivity', 'GetDisciplined'],
  'execution-focus': ['productivity', 'selfimprovement'],
  'execution-meetings': ['management', 'leadership'],
  'execution-review': ['productivity', 'organization'],
  'comm-writing': ['writing'],
  'comm-story': ['publicspeaking', 'writing'],
  'comm-presenting': ['publicspeaking'],
  'comm-feedback': ['leadership', 'management'],
  'founder-product': ['startups', 'productmanagement'],
  'founder-sales': ['sales', 'entrepreneur'],
  'founder-hiring': ['startups', 'HumanResources'],
  'founder-fundraising': ['startups', 'venturecapital'],
};

function normalizeRedditPost(entry: any): RedditPost | null {
  const data = entry?.data;
  if (!data || typeof data.title !== 'string') {
    return null;
  }
  return {
    title: data.title,
    selftext: typeof data.selftext === 'string' ? data.selftext : '',
    permalink: typeof data.permalink === 'string' ? data.permalink : undefined,
    subreddit: typeof data.subreddit === 'string' ? data.subreddit : 'news',
    score: typeof data.score === 'number' ? data.score : 0,
  };
}

function estimateReadMinutes(title: string, body: string): number {
  const words = `${title} ${body}`.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(3, Math.min(10, Math.ceil(words / 120)));
}

async function fetchTopPostFromSubreddit(subreddit: string): Promise<RedditPost | null> {
  try {
    const listing = await fetchJson<RedditListing>(
      `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/top.json?limit=5&t=week`,
      undefined,
      LEARNING_FETCH_TIMEOUT_MS
    );
    const posts = (listing.data?.children ?? [])
      .map((entry) => normalizeRedditPost(entry))
      .filter((post): post is RedditPost => Boolean(post))
      .sort((a, b) => b.score - a.score);
    return posts[0] ?? null;
  } catch {
    return null;
  }
}

function resolveTopicFromSelections(
  sectionId: 'knowledge' | 'career',
  selections: FocusAreaSelections
): FocusTopic | null {
  const section = focusSections.find((item) => item.id === sectionId);
  if (!section) {
    return null;
  }

  const selectedArea = section.areas.find((area) =>
    selections.selectedAreaIds.includes(area.id)
  );

  const inferredArea =
    selectedArea ??
    section.areas.find((area) =>
      area.subcategories.some((subcategory) =>
        selections.selectedSubcategoryIds.includes(subcategory.id)
      )
    ) ??
    section.areas[0];

  if (!inferredArea) {
    return null;
  }

  const selectedSubcategory = inferredArea.subcategories.find((subcategory) =>
    selections.selectedSubcategoryIds.includes(subcategory.id)
  );

  const overrideSubreddits = selectedSubcategory
    ? SUBCATEGORY_SUBREDDIT_OVERRIDES[selectedSubcategory.id]
    : undefined;
  const areaSubreddits = AREA_SUBREDDITS[inferredArea.id] ?? ['worldnews'];
  const subreddits = (overrideSubreddits ?? areaSubreddits).slice(0, 3);

  return {
    sectionId,
    areaId: inferredArea.id,
    areaName: inferredArea.name,
    areaImage: inferredArea.image,
    topicLabel: selectedSubcategory?.name ?? inferredArea.name,
    subreddits,
  };
}

async function fetchTopicTopPost(topic: FocusTopic): Promise<RedditPost | null> {
  const attempts = await Promise.all(
    topic.subreddits.map((subreddit) => fetchTopPostFromSubreddit(subreddit))
  );
  return attempts.find((post): post is RedditPost => Boolean(post)) ?? null;
}

function mapTopicToBook(topic: FocusTopic, post: RedditPost | null): Book {
  if (!post) {
    return {
      ...DEFAULT_BOOK,
      title: `${topic.topicLabel}: curated reads`,
      image: topic.areaImage,
      sourceUrl: `https://www.reddit.com/r/${topic.subreddits[0]}/`,
    };
  }

  return {
    title: post.title,
    readTime: `${estimateReadMinutes(post.title, post.selftext)} min read summary`,
    image: topic.areaImage,
    sourceUrl: post.permalink ? `https://www.reddit.com${post.permalink}` : undefined,
  };
}

function mapTopicToCareerTip(topic: FocusTopic, post: RedditPost | null): CareerTip {
  if (!post) {
    return {
      ...DEFAULT_CAREER_TIP,
      title: `${topic.topicLabel}: practical career playbook`,
      tag: topic.areaName.toUpperCase().slice(0, 18),
      sourceUrl: `https://www.reddit.com/r/${topic.subreddits[0]}/`,
    };
  }

  return {
    title: post.title,
    readTime: `${estimateReadMinutes(post.title, post.selftext)} minutes to read`,
    tag: topic.topicLabel.toUpperCase().slice(0, 18),
    sourceUrl: post.permalink ? `https://www.reddit.com${post.permalink}` : undefined,
  };
}

export async function fetchFocusDrivenContent(): Promise<FocusDrivenContent> {
  const selections = await getFocusAreaSelections();
  const knowledgeTopic = resolveTopicFromSelections('knowledge', selections);
  const careerTopic = resolveTopicFromSelections('career', selections);

  const results = await Promise.allSettled([
    knowledgeTopic ? fetchTopicTopPost(knowledgeTopic) : Promise.resolve(null),
    careerTopic ? fetchTopicTopPost(careerTopic) : Promise.resolve(null),
  ]);
  const knowledgePost = results[0].status === 'fulfilled' ? results[0].value : null;
  const careerPost = results[1].status === 'fulfilled' ? results[1].value : null;

  return {
    book: knowledgeTopic
      ? mapTopicToBook(knowledgeTopic, knowledgePost)
      : DEFAULT_BOOK,
    careerTip: careerTopic
      ? mapTopicToCareerTip(careerTopic, careerPost)
      : DEFAULT_CAREER_TIP,
  };
}
