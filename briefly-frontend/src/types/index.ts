// Widget data types for Home screen

export interface Weather {
  location?: string;
  temp: number;
  unit: string;
  condition: string;
  description: string;
  icon: string;
  sourceCount?: number;
}

export interface Task {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  done: boolean;
  dueAt?: string;
  source?: 'calendar' | 'reminder' | 'backend';
}

export interface Email {
  id: string;
  title: string;
  sender: string;
  time: string;
  preview: string;
}

export interface Signal {
  id: string;
  title: string;
  description: string;
  signal?: string;
  icon: string;
  url?: string;
}

export interface Stock {
  name: string;
  change: string;
  positive: boolean;
}

export interface Portfolio {
  total: string;
  change: string;
  stocks: Stock[];
}

export interface Book {
  title: string;
  readTime: string;
  image: string;
  sourceUrl?: string;
}

export interface CareerTip {
  title: string;
  readTime: string;
  tag: string;
  sourceUrl?: string;
}

export interface SocialPost {
  id: string;
  text: string;
  author: string;
  time: string;
  url?: string;
}

export interface SocialPulse {
  twitter: SocialPost;
  linkedin: SocialPost;
  twitterItems?: SocialPost[];
  linkedinItems?: SocialPost[];
}

export interface UnreadMessage {
  id: string;
  platform: 'Slack' | 'Messenger';
  sender: string;
  preview: string;
  time: string;
  unreadCount: number;
}

export interface Recommendation {
  id: string;
  title: string;
  subtitle: string;
  interest: string;
  url?: string;
}
