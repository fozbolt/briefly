import { fetchJson } from './http';
import {
  fetchDigestSignals,
  fetchRecommendations,
  fetchSocialPulse,
} from './digestService';
import { fetchMarketSnapshot } from './marketService';
import { fetchAggregatedWeather } from './weatherService';
import { fetchConnectedEmails, fetchUnreadMessages } from './integrationService';
import { fetchUpcomingTasks } from './taskService';
import { fetchMorningBriefingData } from './morningBriefingService';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

export interface ListenSection {
  id: string;
  name: string;
  status: string;
  duration: string;
  icon: string;
}

export interface ListenDigestPayload {
  script: string;
  sections: ListenSection[];
  estimatedDurationSec: number;
  generatedAtLabel: string;
}

function toDurationLabel(seconds: number): string {
  const safe = Math.max(1, seconds);
  const minutes = Math.floor(safe / 60);
  const remainder = safe % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function estimateDurationSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const wordsPerMinute = 155;
  return Math.max(45, Math.round((words / wordsPerMinute) * 60));
}

function getGreetingLabel(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function getDateLabel(now: Date): string {
  return now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Try backend narration endpoint first, fall back to client-side generation.
 */
async function fetchBackendNarration(
  userName: string,
): Promise<ListenDigestPayload | null> {
  if (!API_BASE_URL) return null;

  try {
    const payload = await fetchJson<ListenDigestPayload>(
      `${API_BASE_URL}/listen/narration?userName=${encodeURIComponent(userName)}`,
    );
    if (payload && payload.script && payload.script.length > 0) {
      return payload;
    }
  } catch {
    // fall back to client-side
  }
  return null;
}

/**
 * Client-side narration builder (fallback when backend is unavailable).
 */
async function buildClientSideNarration(
  userName: string,
  locations: string[],
): Promise<ListenDigestPayload> {
  const now = new Date();
  const [
    weatherCards,
    signals,
    market,
    socialPulse,
    recommendations,
    tasks,
    emails,
    unreadMessages,
    morningBriefing,
  ] = await Promise.all([
    Promise.all(locations.map((location) => fetchAggregatedWeather(location))),
    fetchDigestSignals('Digest'),
    fetchMarketSnapshot(),
    fetchSocialPulse(),
    fetchRecommendations(),
    fetchUpcomingTasks(),
    fetchConnectedEmails(),
    fetchUnreadMessages(),
    fetchMorningBriefingData(),
  ]);

  const greeting = `${getGreetingLabel(now)}, ${userName}. Today is ${getDateLabel(now)}.`;
  const weatherText = weatherCards
    .map(
      (item) =>
        `In ${item.location}, it's ${item.temp} degrees ${item.unit}, ${item.condition}. ${item.description}`
    )
    .join(' ');

  const briefingText = `Morning briefing. ${morningBriefing.heading}. ${morningBriefing.body}`;

  const tasksText = (tasks.length > 0 ? tasks : [{ title: 'No pending tasks', subtitle: 'Task feeds are syncing' }])
    .map((task) => `${task.title}. ${task.subtitle}.`)
    .join(' ');
  const emailsText = (emails.length > 0 ? emails : [{ title: 'No unread emails', sender: 'Briefly', preview: 'Email providers are syncing.' }])
    .map((email) => `${email.title}, from ${email.sender}. ${email.preview}`)
    .join(' ');
  const unreadText = (unreadMessages.length > 0 ? unreadMessages : [{ platform: 'Messages', sender: 'Briefly', preview: 'Message providers are syncing.' }])
    .map((message) => `${message.platform}. ${message.sender}. ${message.preview}`)
    .join(' ');
  const signalsText = signals
    .map((item) => `${item.title}. ${item.description}`)
    .join(' ');
  const marketText = `Finance update. Portfolio total ${market.total}, overall change ${market.change}. ${market.stocks
    .map((stock) => `${stock.name} ${stock.change}`)
    .join(', ')}.`;
  const socialText = `Social apps. ${socialPulse.twitter.author} says ${socialPulse.twitter.text}. ${socialPulse.linkedin.author} says ${socialPulse.linkedin.text}.`;
  const recommendationText = recommendations
    .map((item) => `${item.title}. ${item.subtitle}`)
    .join(' ');
  const ending = 'That concludes your daily Briefly digest. Have a productive day!';

  const script = [
    greeting,
    weatherText,
    briefingText,
    `Upcoming tasks. ${tasksText}`,
    `Email summaries. ${emailsText}`,
    `Unread messages. ${unreadText}`,
    `Top signals. ${signalsText}`,
    marketText,
    socialText,
    `Recommended for you. ${recommendationText}`,
    ending,
  ].join(' ');

  const estimatedDurationSec = estimateDurationSeconds(script);
  const sectionDuration = Math.max(20, Math.round(estimatedDurationSec / 5));

  return {
    script,
    estimatedDurationSec,
    generatedAtLabel: now.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }),
    sections: [
      {
        id: 'sec-1',
        name: 'Greeting & Weather',
        status: 'Included',
        duration: toDurationLabel(sectionDuration),
        icon: '⛅',
      },
      {
        id: 'sec-2',
        name: 'Briefing, Tasks, Emails',
        status: 'Included',
        duration: toDurationLabel(sectionDuration),
        icon: '📬',
      },
      {
        id: 'sec-3',
        name: 'Signals & Markets',
        status: 'Included',
        duration: toDurationLabel(sectionDuration),
        icon: '📈',
      },
      {
        id: 'sec-4',
        name: 'Social & Recommendations',
        status: 'Included',
        duration: toDurationLabel(sectionDuration),
        icon: '💡',
      },
    ],
  };
}

/**
 * Public entry point: tries backend, falls back to client-side narration.
 */
export async function buildListenDigest(
  userName: string,
  locations: string[]
): Promise<ListenDigestPayload> {
  // Try backend narration first
  const backendPayload = await fetchBackendNarration(userName);
  if (backendPayload) {
    return backendPayload;
  }

  // Fall back to client-side generation
  return buildClientSideNarration(userName, locations);
}
