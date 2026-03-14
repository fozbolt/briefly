import type { TFunction } from 'i18next';

const LABEL_KEY_MAP: Record<string, string> = {
  'World News': 'labels.worldNews',
  Stoicism: 'labels.stoicism',
  Science: 'labels.science',
  Technology: 'labels.technology',
  Finance: 'labels.finance',
  Health: 'labels.health',
  'AI & ML': 'labels.aiMl',
  Crypto: 'labels.crypto',
  Philosophy: 'labels.philosophy',
  Geopolitics: 'labels.geopolitics',
  Learning: 'labels.learning',
  News: 'labels.news',
  Culture: 'labels.culture',
  Productivity: 'labels.productivity',
  Motivation: 'labels.motivation',
  Leadership: 'labels.leadership',
  Mindset: 'labels.mindset',
  Space: 'labels.space',
  History: 'labels.history',
  Nature: 'labels.nature',
  Europe: 'labels.europe',
  Asia: 'labels.asia',
  Africa: 'labels.africa',
  Americas: 'labels.americas',
  'Knowledge & Learning': 'widgets.knowledge',
  'Career & Productivity': 'widgets.career',
  'Book Recommendations': 'labels.bookRecommendations',
  'Finance & Markets': 'labels.financeMarkets',
  'BOOK REC': 'widgets.bookRec',
  'PRO TIP': 'widgets.proTip',
  'Twitter / X': 'widgets.twitter',
  LinkedIn: 'widgets.linkedin',
  Ready: 'listen.ready',
  Loading: 'listen.loading',
  Played: 'listen.played',
  'Now Playing': 'listen.nowPlaying',
  'Up Next': 'listen.upNext',
  Paused: 'listen.paused',
  Completed: 'listen.completed',
  Stopped: 'listen.stopped',
  'Social Pulse': 'widgets.socialPulse',
  'Daily Pulse': 'widgets.dailyPulse',
  'Morning Briefing': 'widgets.morningBriefing',
  'Upcoming Tasks': 'widgets.upcomingTasks',
  'Unread Messages': 'widgets.unreadMessages',
  'Smart Email Summaries': 'widgets.emailSummaries',
  'Recommended just for you': 'widgets.recommendations',
  'Daily Wisdom': 'widgets.dailyWisdom',
  'Random Fact': 'widgets.randomFact',
  Regional: 'labels.regional',
  'Philosophical Branch': 'labels.philosophicalBranch',
  'Science Domains': 'labels.scienceDomains',
  'Specific Science Focus': 'labels.specificScienceFocus',
  'Tech Domains': 'labels.techDomains',
  'Key Applications': 'labels.keyApplications',
  'Finance Markets': 'labels.financeMarkets',
  'Investor Focus': 'labels.investorFocus',
  'Health Domains': 'labels.healthDomains',
  'Wellness Focus': 'labels.wellnessFocus',
  'AI Domains': 'labels.aiDomains',
  'Applied AI Focus': 'labels.appliedAiFocus',
  'Crypto Domains': 'labels.cryptoDomains',
  'On-chain Focus': 'labels.onChainFocus',
  'Philosophy Branches': 'labels.philosophyBranches',
  'Specific Themes': 'labels.specificThemes',
  'FUTURE TECH': 'labels.futureTech',
  ECONOMY: 'labels.economy',
  SYSTEM: 'labels.system',
  Discipline: 'labels.discipline',
  Action: 'labels.action',
  Clear: 'weather.clear',
  'Mostly Clear': 'weather.mostlyClear',
  'Partly Cloudy': 'weather.partlyCloudy',
  Cloudy: 'weather.cloudy',
  Fog: 'weather.fog',
  Rain: 'weather.rain',
  Snow: 'weather.snow',
  Thunderstorm: 'weather.thunderstorm',
  Variable: 'weather.variable',
  Unavailable: 'weather.unavailable',
};

export function translateUiLabel(t: TFunction, label: string): string {
  const translationKey = LABEL_KEY_MAP[label];
  return translationKey ? t(translationKey) : label;
}

export function translateExpandableAction(
  t: TFunction,
  actionText?: 'VIEW ALL' | 'MINIMIZE'
): string | undefined {
  if (!actionText) {
    return undefined;
  }
  return actionText === 'MINIMIZE' ? t('widgets.minimize') : t('widgets.viewAll');
}

export function translateReadTimeText(t: TFunction, readTime: string): string {
  const normalized = readTime.trim();
  if (!normalized) {
    return normalized;
  }

  const lessThanOneMatch = normalized.match(/<\s*1\s*(?:m|min|minute)/i);
  if (lessThanOneMatch) {
    return t('common.lessThanMinRead');
  }

  const numericMatch = normalized.match(/(\d+)\s*(?:m|min|minute|minutes)/i);
  if (numericMatch) {
    return t('common.minRead', { minutes: Number(numericMatch[1]) });
  }

  return normalized;
}

export function translateRelativeTimeText(t: TFunction, value: string): string {
  const normalized = value.trim();
  if (!normalized) {
    return normalized;
  }

  if (normalized.toLowerCase() === 'now' || normalized.toLowerCase() === 'just now') {
    return t('common.now');
  }

  const minutesMatch = normalized.match(/^(\d+)\s*m\s*ago$/i);
  if (minutesMatch) {
    return t('common.minutesAgo', { count: Number(minutesMatch[1]) });
  }

  const hoursMatch = normalized.match(/^(\d+)\s*h\s*ago$/i);
  if (hoursMatch) {
    return t('common.hoursAgo', { count: Number(hoursMatch[1]) });
  }

  const daysMatch = normalized.match(/^(\d+)\s*d\s*ago$/i);
  if (daysMatch) {
    return t('common.daysAgo', { count: Number(daysMatch[1]) });
  }

  return normalized;
}

export function translateWeatherCondition(t: TFunction, condition: string): string {
  return translateUiLabel(t, condition);
}

export function translateWeatherDescription(t: TFunction, description: string): string {
  const normalized = description.trim();
  if (!normalized) {
    return normalized;
  }

  if (normalized === 'We could not resolve this location yet.') {
    return t('weather.locationUnavailable');
  }

  const briAveragedMatch = normalized.match(/^Bri-averaged from (\d+) sources?\.$/i);
  if (briAveragedMatch) {
    return t('weather.briAveragedSources', { count: Number(briAveragedMatch[1]) });
  }

  const averagedMatch = normalized.match(/^Averaged from (\d+) sources?\.$/i);
  if (averagedMatch) {
    return t('weather.averagedSources', { count: Number(averagedMatch[1]) });
  }

  return normalized;
}
