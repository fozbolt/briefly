export interface WisdomQuote {
  quote: string;
  author: string;
  category: string;
  topics?: string[];
}

export interface RandomFactItem {
  title: string;
  body: string;
  icon: string;
  categories?: string[];
}

const WISDOM_QUOTES: WisdomQuote[] = [
  {
    quote: 'Very little is needed to make a happy life; it is all within yourself, in your way of thinking.',
    author: 'Marcus Aurelius',
    category: 'Stoicism',
    topics: ['Stoicism', 'Philosophy', 'Mindset'],
  },
  {
    quote: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
    author: 'Aristotle',
    category: 'Discipline',
    topics: ['Productivity', 'Mindset', 'Leadership'],
  },
  {
    quote: 'Do not wait to strike till the iron is hot, but make it hot by striking.',
    author: 'William Butler Yeats',
    category: 'Action',
    topics: ['Motivation', 'Productivity', 'Mindset'],
  },
  {
    quote: 'A person who never made a mistake never tried anything new.',
    author: 'Albert Einstein',
    category: 'Learning',
    topics: ['Learning', 'Leadership', 'Mindset'],
  },
];

const RANDOM_FACTS: RandomFactItem[] = [
  {
    title: 'Cosmic Recyclers',
    body: 'Every atom in your body was once inside a star that exploded. We are literally made of stardust.',
    icon: 'bulb-outline',
    categories: ['Space', 'Science'],
  },
  {
    title: 'Octopus Intelligence',
    body: 'Octopuses have around 500 million neurons, and many of them are distributed through their arms.',
    icon: 'flask-outline',
    categories: ['Science', 'Nature'],
  },
  {
    title: 'Bananas Are Berries',
    body: 'Botanically, bananas are berries, while strawberries are not.',
    icon: 'planet-outline',
    categories: ['Nature', 'Science'],
  },
  {
    title: 'Speed of Thought',
    body: 'Signals in human neurons can travel up to 120 meters per second.',
    icon: 'flash-outline',
    categories: ['Health', 'Science', 'Technology'],
  },
];

function pickRandomIndex(length: number): number {
  return Math.floor(Math.random() * length);
}

function normalizeLabels(labels: string[]): string[] {
  return labels.map((label) => label.trim().toLowerCase()).filter(Boolean);
}

function pickBatch<T>(
  items: T[],
  count: number
): T[] {
  if (items.length === 0 || count <= 0) {
    return [];
  }

  const safeCount = Math.max(1, Math.round(count));
  const startIndex = pickRandomIndex(items.length);

  return Array.from({ length: safeCount }, (_, index) => {
    const itemIndex = (startIndex + index) % items.length;
    return items[itemIndex];
  });
}

function filterQuotesByTopics(quotes: WisdomQuote[], selectedTopics: string[]): WisdomQuote[] {
  const normalizedTopics = normalizeLabels(selectedTopics);
  if (normalizedTopics.length === 0) {
    return quotes;
  }

  const filtered = quotes.filter((quote) => {
    const quoteTopics = normalizeLabels([quote.category, ...(quote.topics ?? [])]);
    return quoteTopics.some((topic) => normalizedTopics.includes(topic));
  });

  return filtered.length > 0 ? filtered : quotes;
}

function filterFactsByCategories(
  facts: RandomFactItem[],
  selectedCategories: string[]
): RandomFactItem[] {
  const normalizedCategories = normalizeLabels(selectedCategories);
  if (normalizedCategories.length === 0) {
    return facts;
  }

  const filtered = facts.filter((fact) => {
    const factCategories = normalizeLabels(fact.categories ?? []);
    return factCategories.some((category) => normalizedCategories.includes(category));
  });

  return filtered.length > 0 ? filtered : facts;
}

export async function fetchDailyWisdom(): Promise<WisdomQuote> {
  const list = await fetchDailyWisdomList(1);
  if (!list.length) throw new Error('No wisdom quotes available');
  return list[0];
}

export async function fetchRandomFact(): Promise<RandomFactItem> {
  return (await fetchRandomFactList(1))[0];
}

export async function fetchDailyWisdomList(
  count = 1,
  selectedTopics: string[] = []
): Promise<WisdomQuote[]> {
  return pickBatch(filterQuotesByTopics(WISDOM_QUOTES, selectedTopics), count);
}

export async function fetchRandomFactList(
  count = 1,
  selectedCategories: string[] = []
): Promise<RandomFactItem[]> {
  return pickBatch(filterFactsByCategories(RANDOM_FACTS, selectedCategories), count);
}
