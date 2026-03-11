export interface WisdomQuote {
  quote: string;
  author: string;
  category: string;
}

export interface RandomFactItem {
  title: string;
  body: string;
  icon: string;
}

const WISDOM_QUOTES: WisdomQuote[] = [
  {
    quote: 'Very little is needed to make a happy life; it is all within yourself, in your way of thinking.',
    author: 'Marcus Aurelius',
    category: 'Stoicism',
  },
  {
    quote: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
    author: 'Aristotle',
    category: 'Discipline',
  },
  {
    quote: 'Do not wait to strike till the iron is hot, but make it hot by striking.',
    author: 'William Butler Yeats',
    category: 'Action',
  },
  {
    quote: 'A person who never made a mistake never tried anything new.',
    author: 'Albert Einstein',
    category: 'Learning',
  },
];

const RANDOM_FACTS: RandomFactItem[] = [
  {
    title: 'Cosmic Recyclers',
    body: 'Every atom in your body was once inside a star that exploded. We are literally made of stardust.',
    icon: 'bulb-outline',
  },
  {
    title: 'Octopus Intelligence',
    body: 'Octopuses have around 500 million neurons, and many of them are distributed through their arms.',
    icon: 'flask-outline',
  },
  {
    title: 'Bananas Are Berries',
    body: 'Botanically, bananas are berries, while strawberries are not.',
    icon: 'planet-outline',
  },
  {
    title: 'Speed of Thought',
    body: 'Signals in human neurons can travel up to 120 meters per second.',
    icon: 'flash-outline',
  },
];

function pickRandomIndex(length: number): number {
  return Math.floor(Math.random() * length);
}

export async function fetchDailyWisdom(): Promise<WisdomQuote> {
  return WISDOM_QUOTES[pickRandomIndex(WISDOM_QUOTES.length)];
}

export async function fetchRandomFact(): Promise<RandomFactItem> {
  return RANDOM_FACTS[pickRandomIndex(RANDOM_FACTS.length)];
}
