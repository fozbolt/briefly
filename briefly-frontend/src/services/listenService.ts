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
import { translateContentValues } from './contentTranslationService';
import i18n from '../i18n';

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

interface ListenCopy {
  morning: string;
  afternoon: string;
  evening: string;
  todayIs: string;
  weatherDisabled: string;
  weatherLabel: string;
  briefingLabel: string;
  tasksLabel: string;
  emailsLabel: string;
  unreadLabel: string;
  signalsLabel: string;
  marketLabel: string;
  socialLabel: string;
  recommendationsLabel: string;
  ending: string;
  noTasks: string;
  noEmails: string;
  noUnread: string;
  financeLead: string;
  inLocation: (location: string, temp: number, unit: string, condition: string, description: string) => string;
  fromSender: (sender: string) => string;
}

const FALLBACK_LISTEN_COPY = {
  en: {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    todayIs: 'Today is',
    weatherDisabled: 'Weather updates are off until you add a location in Daily Pulse.',
    weatherLabel: 'Weather update.',
    briefingLabel: 'Morning briefing.',
    tasksLabel: 'Upcoming tasks.',
    emailsLabel: 'Email summaries.',
    unreadLabel: 'Unread messages.',
    signalsLabel: 'Top signals.',
    marketLabel: 'Finance update.',
    socialLabel: 'Social apps.',
    recommendationsLabel: 'Recommended for you.',
    ending: 'That concludes your daily Briefly digest. Have a productive day!',
    noTasks: 'You have no upcoming calendar or reminder items.',
    noEmails: 'There are no connected unread email summaries right now.',
    noUnread: 'There are no unread Slack or Messenger conversations to report.',
    financeLead: 'Portfolio total',
    overallChange: 'overall change',
    sectionGreetingWeather: 'Greeting & Weather',
    sectionBriefingTasks: 'Briefing & Tasks',
    sectionSignalsMarket: 'Signals & Markets',
    sectionRecommendations: 'Recommendations',
    included: 'Included',
  },
  hr: {
    morning: 'Dobro jutro',
    afternoon: 'Dobar dan',
    evening: 'Dobra večer',
    todayIs: 'Danas je',
    weatherDisabled: 'Vremenske informacije su isključene dok ne dodate lokaciju u Dnevni puls.',
    weatherLabel: 'Vremenska prognoza.',
    briefingLabel: 'Jutarnji pregled.',
    tasksLabel: 'Nadolazeći zadaci.',
    emailsLabel: 'Sažeci e-pošte.',
    unreadLabel: 'Nepročitane poruke.',
    signalsLabel: 'Glavni signali.',
    marketLabel: 'Pregled tržišta.',
    socialLabel: 'Društvene aplikacije.',
    recommendationsLabel: 'Preporučeno za vas.',
    ending: 'To je vaš današnji Briefly pregled.',
    noTasks: 'Nemate nadolazećih kalendarskih događaja ni podsjetnika.',
    noEmails: 'Trenutno nema nepročitanih sažetaka e-pošte s povezanih računa.',
    noUnread: 'Trenutno nema nepročitanih Slack ili Messenger razgovora za prijaviti.',
    financeLead: 'Ukupan portfelj',
    overallChange: 'ukupna promjena',
    sectionGreetingWeather: 'Pozdrav i vrijeme',
    sectionBriefingTasks: 'Pregled i zadaci',
    sectionSignalsMarket: 'Signali i tržišta',
    sectionRecommendations: 'Preporuke',
    included: 'Uključeno',
  },
} as const;

function getFallbackValue(
  language: string,
  key: keyof (typeof FALLBACK_LISTEN_COPY)['en']
): string {
  return FALLBACK_LISTEN_COPY[language as keyof typeof FALLBACK_LISTEN_COPY]?.[key]
    ?? FALLBACK_LISTEN_COPY.en[key];
}

function translateWithFallback(
  key: string,
  language: string,
  defaultValue: string,
  values?: Record<string, unknown>
): string {
  const translated = i18n.t(key, {
    lng: language,
    defaultValue,
    ...(values ?? {}),
  });

  return typeof translated === 'string' && translated.trim().length > 0
    ? translated
    : defaultValue;
}

function toDurationLabel(seconds: number): string {
  const safe = Math.max(1, seconds);
  const minutes = Math.floor(safe / 60);
  const remainder = safe % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function normalizeLanguageCode(language?: string): string {
  const normalized = language?.trim().toLowerCase().split(/[-_]/)[0];
  return normalized || 'en';
}

function estimateDurationSeconds(text: string, language: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const normalized = normalizeLanguageCode(language);
  const wordsPerMinute = normalized === 'hr' ? 130 : normalized === 'ja' || normalized === 'zh' || normalized === 'ko' ? 120 : 150;
  return Math.max(45, Math.round((words / wordsPerMinute) * 60));
}

function getLanguageCopy(language?: string): ListenCopy {
  const lng = normalizeLanguageCode(language);
  return {
    morning: translateWithFallback('listen.copyMorning', lng, getFallbackValue(lng, 'morning')),
    afternoon: translateWithFallback('listen.copyAfternoon', lng, getFallbackValue(lng, 'afternoon')),
    evening: translateWithFallback('listen.copyEvening', lng, getFallbackValue(lng, 'evening')),
    todayIs: translateWithFallback('listen.copyTodayIs', lng, getFallbackValue(lng, 'todayIs')),
    weatherDisabled: translateWithFallback(
      'listen.copyWeatherDisabled',
      lng,
      getFallbackValue(lng, 'weatherDisabled')
    ),
    weatherLabel: translateWithFallback('listen.copyWeatherLabel', lng, getFallbackValue(lng, 'weatherLabel')),
    briefingLabel: translateWithFallback('listen.copyBriefingLabel', lng, getFallbackValue(lng, 'briefingLabel')),
    tasksLabel: translateWithFallback('listen.copyTasksLabel', lng, getFallbackValue(lng, 'tasksLabel')),
    emailsLabel: translateWithFallback('listen.copyEmailsLabel', lng, getFallbackValue(lng, 'emailsLabel')),
    unreadLabel: translateWithFallback('listen.copyUnreadLabel', lng, getFallbackValue(lng, 'unreadLabel')),
    signalsLabel: translateWithFallback('listen.copySignalsLabel', lng, getFallbackValue(lng, 'signalsLabel')),
    marketLabel: translateWithFallback('listen.copyMarketLabel', lng, getFallbackValue(lng, 'marketLabel')),
    socialLabel: translateWithFallback('listen.copySocialLabel', lng, getFallbackValue(lng, 'socialLabel')),
    recommendationsLabel: translateWithFallback(
      'listen.copyRecommendationsLabel',
      lng,
      getFallbackValue(lng, 'recommendationsLabel')
    ),
    ending: translateWithFallback(
      'listen.copyEnding',
      lng,
      getFallbackValue(lng, 'ending')
    ),
    noTasks: translateWithFallback(
      'listen.copyNoTasks',
      lng,
      getFallbackValue(lng, 'noTasks')
    ),
    noEmails: translateWithFallback(
      'listen.copyNoEmails',
      lng,
      getFallbackValue(lng, 'noEmails')
    ),
    noUnread: translateWithFallback(
      'listen.copyNoUnread',
      lng,
      getFallbackValue(lng, 'noUnread')
    ),
    financeLead: translateWithFallback('listen.copyFinanceLead', lng, getFallbackValue(lng, 'financeLead')),
    inLocation: (location, temp, unit, condition, description) =>
      translateWithFallback(
        'listen.copyInLocation',
        lng,
        lng === 'hr'
          ? `U ${location} je ${temp} stupnjeva ${unit}, ${condition}. ${description}`
          : `In ${location}, it's ${temp} degrees ${unit}, ${condition}. ${description}`,
        {
          location,
          temp,
          unit,
          condition,
          description,
        }
      ),
    fromSender: (sender) =>
      translateWithFallback(
        'listen.copyFromSender',
        lng,
        lng === 'hr' ? `od ${sender}` : `from ${sender}`,
        { sender }
      ),
  };
}

function getGreetingLabel(now: Date, language: string): string {
  const copy = getLanguageCopy(language);
  const hour = now.getHours();
  if (hour < 12) return copy.morning;
  if (hour < 18) return copy.afternoon;
  return copy.evening;
}

function getDateLabel(now: Date, language: string): string {
  return now.toLocaleDateString(language || undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

async function buildClientSideNarration(
  userName: string,
  locations: string[],
  language: string
): Promise<ListenDigestPayload> {
  const now = new Date();
  const normalizedLanguage = normalizeLanguageCode(language);
  const copy = getLanguageCopy(language);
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

  // Translate fetched content before building the narration script.
  // Collect all English text strings that need translation.
  const contentValues: string[] = [
    ...signals.flatMap((item) => [item.title, item.description]),
    ...recommendations.flatMap((item) => [item.title, item.subtitle]),
    socialPulse.twitter.text,
    socialPulse.linkedin.text,
    morningBriefing.heading,
    morningBriefing.body,
    ...tasks.flatMap((task) => [task.title, task.subtitle]),
    ...emails.flatMap((email) => [email.title, email.preview]),
    ...unreadMessages.map((message) => message.preview),
    ...weatherCards.flatMap((item) => [item.condition, item.description]),
    market.total,
  ].filter((value): value is string => typeof value === 'string' && value.trim().length > 0);

  let tx: Record<string, string> = {};
  try {
    tx = await translateContentValues(normalizedLanguage, contentValues);
  } catch {
    // Translation failed – fall back to original English content.
  }

  // Helper: look up translated value, falling back to original.
  const t = (value: string | undefined | null): string => {
    if (!value) return '';
    return tx[value] ?? value;
  };

  const greeting = `${getGreetingLabel(now, language)}, ${userName}. ${copy.todayIs} ${getDateLabel(now, language)}.`;
  const weatherText =
    weatherCards.length > 0
      ? weatherCards
          .map(
            (item) =>
              copy.inLocation(item.location, item.temp, item.unit, t(item.condition), t(item.description))
          )
          .join(' ')
      : copy.weatherDisabled;

  const briefingText = `${copy.briefingLabel} ${t(morningBriefing.heading)}. ${t(morningBriefing.body)}`;

  const tasksText =
    tasks.length > 0
      ? tasks.map((task) => `${t(task.title)}. ${t(task.subtitle)}.`).join(' ')
      : copy.noTasks;
  const emailsText =
    emails.length > 0
      ? emails
          .map((email) => `${t(email.title)}, ${copy.fromSender(email.sender)}. ${t(email.preview)}`)
          .join(' ')
      : copy.noEmails;
  const unreadText =
    unreadMessages.length > 0
      ? unreadMessages
          .map((message) => `${message.platform}. ${message.sender}. ${t(message.preview)}`)
          .join(' ')
      : copy.noUnread;
  const signalsText = signals
    .map((item) => `${t(item.title)}. ${t(item.description)}`)
    .join(' ');
  const marketText = `${copy.marketLabel} ${copy.financeLead} ${t(market.total)}, ${translateWithFallback(
    'listen.copyOverallChange',
    normalizedLanguage,
    getFallbackValue(normalizedLanguage, 'overallChange')
  )} ${market.change}. ${market.stocks
    .map((stock) => `${stock.name} ${stock.change}`)
    .join(', ')}.`;
  const socialText = `${copy.socialLabel} ${translateWithFallback(
    'listen.copySocialChannel',
    normalizedLanguage,
    `${socialPulse.twitter.author} says ${t(socialPulse.twitter.text)}.`,
    {
      author: socialPulse.twitter.author,
      text: t(socialPulse.twitter.text),
    }
  )} ${translateWithFallback(
    'listen.copySocialChannel',
    normalizedLanguage,
    `${socialPulse.linkedin.author} says ${t(socialPulse.linkedin.text)}.`,
    {
      author: socialPulse.linkedin.author,
      text: t(socialPulse.linkedin.text),
    }
  )}`;
  const recommendationText = recommendations
    .map((item) => `${t(item.title)}. ${t(item.subtitle)}`)
    .join(' ');
  const ending = copy.ending;

  const script = [
    greeting,
    `${copy.weatherLabel} ${weatherText}`,
    briefingText,
    `${copy.tasksLabel} ${tasksText}`,
    `${copy.emailsLabel} ${emailsText}`,
    `${copy.unreadLabel} ${unreadText}`,
    `${copy.signalsLabel} ${signalsText}`,
    marketText,
    socialText,
    `${copy.recommendationsLabel} ${recommendationText}`,
    ending,
  ].join(' ');

  const estimatedDurationSec = estimateDurationSeconds(script, normalizedLanguage);
  const sectionDuration = Math.max(20, Math.round(estimatedDurationSec / 5));

  return {
    script,
    estimatedDurationSec,
    generatedAtLabel: now.toLocaleTimeString(normalizedLanguage || undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }),
    sections: [
      {
        id: 'sec-1',
        name: translateWithFallback(
          'listen.copySectionGreetingWeather',
          normalizedLanguage,
          getFallbackValue(normalizedLanguage, 'sectionGreetingWeather')
        ),
        status: translateWithFallback(
          'listen.copyIncluded',
          normalizedLanguage,
          getFallbackValue(normalizedLanguage, 'included')
        ),
        duration: toDurationLabel(sectionDuration),
        icon: '⛅',
      },
      {
        id: 'sec-2',
        name: translateWithFallback(
          'listen.copySectionBriefingTasks',
          normalizedLanguage,
          getFallbackValue(normalizedLanguage, 'sectionBriefingTasks')
        ),
        status: translateWithFallback(
          'listen.copyIncluded',
          normalizedLanguage,
          getFallbackValue(normalizedLanguage, 'included')
        ),
        duration: toDurationLabel(sectionDuration),
        icon: '📬',
      },
      {
        id: 'sec-3',
        name: translateWithFallback(
          'listen.copySectionSignalsMarket',
          normalizedLanguage,
          getFallbackValue(normalizedLanguage, 'sectionSignalsMarket')
        ),
        status: translateWithFallback(
          'listen.copyIncluded',
          normalizedLanguage,
          getFallbackValue(normalizedLanguage, 'included')
        ),
        duration: toDurationLabel(sectionDuration),
        icon: '📈',
      },
      {
        id: 'sec-4',
        name: translateWithFallback(
          'listen.copySectionRecommendations',
          normalizedLanguage,
          getFallbackValue(normalizedLanguage, 'sectionRecommendations')
        ),
        status: translateWithFallback(
          'listen.copyIncluded',
          normalizedLanguage,
          getFallbackValue(normalizedLanguage, 'included')
        ),
        duration: toDurationLabel(sectionDuration),
        icon: '💡',
      },
    ],
  };
}

export async function buildListenDigest(
  userName: string,
  locations: string[],
  language: string = 'en'
): Promise<ListenDigestPayload> {
  return buildClientSideNarration(userName, locations, normalizeLanguageCode(language));
}
