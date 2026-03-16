import { postJson } from './http';
import {
  getCurrentAuthToken,
  getCurrentUserProfile,
  getPreferredDisplayName,
  updateCurrentUserProfile,
} from './authService';
import {
  getCommuteRoute,
  getDigestSchedule,
  getFocusAreaSelections,
  getLanguage,
  getNewsCategoryPreferences,
  getSelectedPortfolioSymbols,
  getSocialPulsePreferences,
  getTemperatureUnit,
  getUtilitySocialPreferences,
  getWeatherLocations,
  getWidgetLayoutPreferences,
  getWidgetOrderPreferences,
  getQuoteFactPreferences,
  getAppTheme,
  setAppTheme,
  setCommuteRoute,
  setDigestSchedule,
  setNewsCategoryPreferences,
  setQuoteFactPreferences,
  setSelectedPortfolioSymbols,
  setSocialPulsePreferences,
  setTemperatureUnit,
  setUtilitySocialPreferences,
  setWeatherLocations,
  setWidgetLayoutPreferences,
  setWidgetOrderPreferences,
  type CommuteRoute,
  type TemperatureUnit,
  type WidgetPreferenceKey,
} from './preferencesService';
import { applyLanguagePreference, APP_LANGUAGE_OPTIONS, LANGUAGE_LABELS } from '../i18n';
import { fetchAggregatedWeather } from './weatherService';
import { fetchDigestSignals, fetchRecommendations, fetchSocialPulse } from './digestService';
import { fetchUpcomingTasks } from './taskService';
import {
  fetchConnectedEmails,
  fetchUnreadMessages,
  getIntegrationConnections,
} from './integrationService';
import { fetchDailyWisdom, fetchRandomFact } from './wisdomFactService';
import { fetchFocusDrivenContent } from './learningService';
import { fetchMarketSnapshot } from './marketService';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const FREE_LLM_MODEL = process.env.EXPO_PUBLIC_FREE_LLM_MODEL ?? 'openai-fast';
const FREE_LLM_BASE = process.env.EXPO_PUBLIC_FREE_LLM_BASE ?? 'https://text.pollinations.ai';

interface ChatApiResponse {
  message?: string;
}

export interface FrontendBriContext {
  userName?: string;
  weather?: Array<{ location?: string; condition?: string; temp?: number; unit?: string }>;
  signals?: Array<{ title: string; summary?: string }>;
  tasks?: Array<{ title: string; time?: string }>;
  digestTab?: string;
  finance?: {
    total?: string;
    change?: string;
    stocks?: Array<{ name: string; change: string; positive: boolean }>;
  };
  recommendations?: Array<{ title: string; summary?: string }>;
  socialPulse?: {
    twitter: Array<{ author: string; text: string; time?: string }>;
    linkedin: Array<{ author: string; text: string; time?: string }>;
  };
  emailSummaries?: Array<{ sender: string; title: string }>;
  unreadMessages?: Array<{ platform: string; sender: string; preview: string }>;
  wisdom?: { quote: string; author: string; category?: string } | null;
  fact?: { title: string; body: string } | null;
  learning?: {
    bookTitle?: string;
    careerTipTitle?: string;
  } | null;
  settings?: {
    language: string;
    temperatureUnit: TemperatureUnit;
    weatherLocations: string[];
    commuteRouteConfigured: boolean;
    digestSchedule: Array<{ name: string; time: string; enabled: boolean }>;
    integrations: Record<'gmail' | 'outlook' | 'slack' | 'messenger', boolean>;
    activeNewsCategories?: Array<{ id: string; name: string; quantity: number }>;
    focusAreas?: string[];
    focusSubcategories?: string[];
    quoteCategories?: string[];
    factCategories?: string[];
    quoteCount?: number;
    factCount?: number;
    portfolioSymbols?: string[];
    socialPulseCounts?: {
      twitter: number;
      linkedin: number;
    };
    enabledWidgets?: string[];
  };
}

export interface BriWeatherObservation {
  source: string;
  tempC?: number;
  condition?: string;
}

export interface BriWeatherAggregate {
  averageTempC: number;
  condition: string;
}

export interface ChatTurn {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

const FALLBACK_RESPONSES = [
  'I can help with coding, writing, planning, learning, and daily decisions. Ask me anything.',
  'I can reason through complex questions step by step and give a concise final answer.',
  'I can switch styles too: short answer, detailed explanation, or practical action plan.',
];

type BriSettingsActionResult = {
  handled: boolean;
  response?: string;
};

const WIDGET_NAME_MAP: Record<string, WidgetPreferenceKey> = {
  'morning briefing': 'morningBriefing',
  'morning': 'morningBriefing',
  'briefing': 'morningBriefing',
  'daily pulse': 'dailyPulse',
  'pulse': 'dailyPulse',
  'three things': 'threeThings',
  'news signals': 'threeThings',
  'signals': 'threeThings',
  'personalized news': 'personalizedNews',
  'news': 'personalizedNews',
  'email digest': 'emailDigest',
  'email': 'emailDigest',
  'emails': 'emailDigest',
  'upcoming tasks': 'upcomingTasks',
  'tasks': 'upcomingTasks',
  'unread messages': 'unreadMessages',
  'messages': 'unreadMessages',
  'social pulse': 'socialPulse',
  'social': 'socialPulse',
  'finance overview': 'financeOverview',
  'finance': 'financeOverview',
  'finance widget': 'financeOverview',
  'portfolio widget': 'financeOverview',
  'knowledge learning': 'knowledgeLearning',
  'knowledge': 'knowledgeLearning',
  'learning': 'knowledgeLearning',
  'career productivity': 'careerProductivity',
  'career': 'careerProductivity',
  'productivity': 'careerProductivity',
  'recommendations': 'recommendations',
  'recommended': 'recommendations',
  'quote of day': 'quoteOfDay',
  'quote': 'quoteOfDay',
  'quotes': 'quoteOfDay',
  'daily fact': 'dailyFact',
  'fact': 'dailyFact',
  'facts': 'dailyFact',
};

const WIDGET_DISPLAY_NAMES: Record<WidgetPreferenceKey, string> = {
  morningBriefing: 'Morning Briefing',
  dailyPulse: 'Daily Pulse',
  threeThings: 'News Signals',
  personalizedNews: 'Personalized News',
  emailDigest: 'Email Digest',
  upcomingTasks: 'Upcoming Tasks',
  unreadMessages: 'Unread Messages',
  socialPulse: 'Social Pulse',
  financeOverview: 'Finance Overview',
  knowledgeLearning: 'Knowledge & Learning',
  careerProductivity: 'Career & Productivity',
  recommendations: 'Recommendations',
  quoteOfDay: 'Quote of the Day',
  dailyFact: 'Daily Fact',
};

const LANGUAGE_NAME_MAP: Record<string, string> = {
  english: 'en',
  croatian: 'hr',
  hrvatski: 'hr',
  german: 'de',
  deutsch: 'de',
  spanish: 'es',
  español: 'es',
  french: 'fr',
  français: 'fr',
  italian: 'it',
  italiano: 'it',
  slovenian: 'sl',
  slovenščina: 'sl',
  portuguese: 'pt',
  português: 'pt',
  dutch: 'nl',
  nederlands: 'nl',
  polish: 'pl',
  polski: 'pl',
  czech: 'cs',
  čeština: 'cs',
  swedish: 'sv',
  svenska: 'sv',
  danish: 'da',
  dansk: 'da',
  finnish: 'fi',
  suomi: 'fi',
  turkish: 'tr',
  türkçe: 'tr',
  arabic: 'ar',
  hindi: 'hi',
  japanese: 'ja',
  korean: 'ko',
  chinese: 'zh',
};

const NEWS_CATEGORY_ALIASES: Record<string, string> = {
  geopolitics: 'geopolitics',
  politics: 'geopolitics',
  world: 'geopolitics',
  technology: 'technology',
  tech: 'technology',
  science: 'science',
  stoicism: 'stoicism',
  philosophy: 'stoicism',
  finance: 'finance',
  investing: 'finance',
  stocks: 'finance',
  health: 'health',
  medicine: 'health',
  wellness: 'health',
  climate: 'climate',
  energy: 'climate',
  environment: 'climate',
  business: 'business',
  economics: 'business',
  economy: 'business',
  culture: 'culture',
  books: 'culture',
  media: 'culture',
};

const UTILITY_TOGGLE_MAP: Record<string, keyof import('./preferencesService').UtilitySocialPreferences> = {
  'daily job tips': 'dailyJobTips',
  'job tips': 'dailyJobTips',
  'linkedin newsletter': 'linkedInNewsletter',
  'newsletter': 'linkedInNewsletter',
  'calendar summaries': 'calendarSummaries',
  'calendar summary': 'calendarSummaries',
  'calendar': 'calendarSummaries',
  'task aggregator': 'taskAggregator',
  'task aggregation': 'taskAggregator',
};

const SETTINGS_HELP_TEXT =
  'You can ask me to change settings like:\n' +
  '• Widgets: "enable/disable [widget name] widget"\n' +
  '• Widget order: "move [widget] up/down"\n' +
  '• Portfolio: "add TSLA to portfolio", "remove AAPL from portfolio"\n' +
  '• Temperature: "set temperature to celsius/fahrenheit"\n' +
  '• Weather: "add/remove weather location [city]"\n' +
  '• Commute: "set route from A to B", "clear commute route"\n' +
  '• Theme: "set dark/light/system theme"\n' +
  '• Language: "change language to [language]"\n' +
  '• Digest schedule: "enable/disable morning digest"\n' +
  '• News: "set technology news to 3"\n' +
  '• Quotes/Facts: "set quotes per day to 2"\n' +
  '• Social: "set twitter count to 3"\n' +
  '• Profile: "change my name to [name]"\n' +
  '• Utility: "enable/disable daily job tips"\n' +
  '• "show my settings" to see current configuration';
const DIGEST_HELP_TEXT =
  'You can ask for digest data: "show my digest", "show news", "show weather", "show tasks", "show facts", "show wisdom", "show finance", "show recommendations", "show social", "show emails", "show unread messages", or "show learning".';
function usesCroatianLanguage(language?: string | null): boolean {
  return typeof language === 'string' && language.toLowerCase().startsWith('hr');
}

function getAccessHelpText(language?: string | null): string {
  if (usesCroatianLanguage(language)) {
    return 'Da. Imam pristup sigurnom, neosjetljivom kontekstu iz aplikacije koji si već odabrao, uključujući tvoje postavke, odabrane kategorije, vremenske lokacije, portfelj, raspored i trenutno prikazane stavke na Homeu.';
  }

  return 'Yes. I can use the sanitized in-app context you already chose, like your selected digest categories, focus areas, quote/fact preferences, weather locations, portfolio symbols, widget layout, schedule, and the current digest items on Home.';
}

function normalizeLocationName(value: string): string {
  const compact = value.replace(/\s+/g, ' ').trim();
  if (!compact) return '';
  return compact
    .split(' ')
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1).toLowerCase()}`)
    .join(' ');
}

function formatCommuteRoute(route: CommuteRoute | null): string {
  if (!route) {
    return 'not set';
  }
  return `${route.origin} -> ${route.destination}`;
}

async function buildSettingsSummary(): Promise<string> {
  const [
    unit,
    weatherLocations,
    commuteRoute,
    schedule,
    integrations,
    widgetLayout,
    portfolioSymbols,
    newsCategories,
    quoteFactPrefs,
    socialPulsePrefs,
    utilityPrefs,
    language,
    theme,
  ] = await Promise.all([
    getTemperatureUnit(),
    getWeatherLocations(),
    getCommuteRoute(),
    getDigestSchedule(),
    getIntegrationConnections(),
    getWidgetLayoutPreferences(),
    getSelectedPortfolioSymbols(),
    getNewsCategoryPreferences(),
    getQuoteFactPreferences(),
    getSocialPulsePreferences(),
    getUtilitySocialPreferences(),
    getLanguage().catch(() => 'en'),
    getAppTheme(),
  ]);
  const activeSchedule = schedule.filter((item: { enabled: boolean }) => item.enabled);
  const connectedProviders = (Object.keys(integrations) as Array<keyof typeof integrations>)
    .filter((provider) => integrations[provider]?.connected)
    .join(', ');
  const enabledWidgets = (Object.entries(widgetLayout) as [WidgetPreferenceKey, boolean][])
    .filter(([, enabled]) => enabled)
    .map(([key]) => WIDGET_DISPLAY_NAMES[key] ?? key);
  const disabledWidgets = (Object.entries(widgetLayout) as [WidgetPreferenceKey, boolean][])
    .filter(([, enabled]) => !enabled)
    .map(([key]) => WIDGET_DISPLAY_NAMES[key] ?? key);
  const activeCategories = newsCategories
    .filter((c: { quantity: number }) => c.quantity > 0)
    .map((c: { name: string; quantity: number }) => `${c.name} (${c.quantity})`);

  return [
    'Current settings:',
    `- Theme: ${theme}`,
    `- Language: ${LANGUAGE_LABELS[language as keyof typeof LANGUAGE_LABELS] ?? language}`,
    `- Temperature unit: ${unit === 'C' ? 'Celsius' : 'Fahrenheit'}`,
    `- Weather locations (${weatherLocations.length}/5): ${weatherLocations.join(', ') || 'none'}`,
    `- Commute route: ${formatCommuteRoute(commuteRoute)}`,
    `- Portfolio (${portfolioSymbols.length}/20): ${portfolioSymbols.join(', ') || 'none'}`,
    `- Digest schedule: ${
      activeSchedule.length > 0
        ? activeSchedule.map((item: { name: string; time: string }) => `${item.name} (${item.time})`).join(', ')
        : 'all digests disabled'
    }`,
    `- News categories: ${activeCategories.join(', ') || 'none active'}`,
    `- Quotes per day: ${quoteFactPrefs.quotesPerDay}, Facts per day: ${quoteFactPrefs.factsPerDay}`,
    `- Social pulse: Twitter ${socialPulsePrefs.twitterCount}, LinkedIn ${socialPulsePrefs.linkedinCount}`,
    `- Enabled widgets (${enabledWidgets.length}): ${enabledWidgets.join(', ')}`,
    disabledWidgets.length > 0 ? `- Disabled widgets: ${disabledWidgets.join(', ')}` : '',
    `- Daily job tips: ${utilityPrefs.dailyJobTips ? 'on' : 'off'}, Calendar summaries: ${utilityPrefs.calendarSummaries ? 'on' : 'off'}, Task aggregator: ${utilityPrefs.taskAggregator ? 'on' : 'off'}`,
    `- Connected integrations: ${connectedProviders || 'none'}`,
  ].filter(Boolean).join('\n');
}

function resolveWidgetKey(text: string): WidgetPreferenceKey | null {
  const lower = text.toLowerCase().trim();
  // Try exact match first
  if (WIDGET_NAME_MAP[lower]) return WIDGET_NAME_MAP[lower];
  // Try partial match — find the longest alias that appears in the text
  let bestMatch: WidgetPreferenceKey | null = null;
  let bestLen = 0;
  for (const [alias, key] of Object.entries(WIDGET_NAME_MAP)) {
    if (lower.includes(alias) && alias.length > bestLen) {
      bestMatch = key;
      bestLen = alias.length;
    }
  }
  return bestMatch;
}

function resolveLanguageCode(text: string): string | null {
  const lower = text.toLowerCase().trim();
  // Try direct code match (e.g., "en", "hr")
  if ((APP_LANGUAGE_OPTIONS as readonly string[]).includes(lower)) return lower;
  // Try name match
  if (LANGUAGE_NAME_MAP[lower]) return LANGUAGE_NAME_MAP[lower];
  // Try partial match in text
  for (const [name, code] of Object.entries(LANGUAGE_NAME_MAP)) {
    if (lower.includes(name)) return code;
  }
  for (const code of APP_LANGUAGE_OPTIONS) {
    if (lower.includes(code)) return code;
  }
  return null;
}

function resolveNewsCategoryId(text: string): string | null {
  const lower = text.toLowerCase().trim();
  if (NEWS_CATEGORY_ALIASES[lower]) return NEWS_CATEGORY_ALIASES[lower];
  for (const [alias, id] of Object.entries(NEWS_CATEGORY_ALIASES)) {
    if (lower.includes(alias)) return id;
  }
  return null;
}

function resolveUtilityToggle(text: string): keyof import('./preferencesService').UtilitySocialPreferences | null {
  const lower = text.toLowerCase().trim();
  for (const [alias, key] of Object.entries(UTILITY_TOGGLE_MAP)) {
    if (lower.includes(alias)) return key;
  }
  return null;
}

async function handleSettingsIntent(message: string): Promise<BriSettingsActionResult> {
  const normalized = message.trim().toLowerCase();
  if (!normalized) return { handled: false };

  // --- Show settings summary ---
  const wantsSettingsSummary =
    /\b(show|view|read|check|what are|list)\b/.test(normalized) &&
    /\b(setting|settings|preferences|config)\b/.test(normalized);
  if (wantsSettingsSummary) {
    return { handled: true, response: await buildSettingsSummary() };
  }

  // --- Temperature unit ---
  const celsiusIntent = /\b(set|change|switch|use)\b.*\b(temp|temperature)\b.*\b(c|celsius)\b/.test(normalized);
  if (celsiusIntent) {
    await setTemperatureUnit('C');
    return { handled: true, response: 'Done. Temperature unit is now Celsius.' };
  }
  const fahrenheitIntent = /\b(set|change|switch|use)\b.*\b(temp|temperature)\b.*\b(f|fahrenheit)\b/.test(normalized);
  if (fahrenheitIntent) {
    await setTemperatureUnit('F');
    return { handled: true, response: 'Done. Temperature unit is now Fahrenheit.' };
  }

  // --- Weather locations ---
  const addLocationMatch = normalized.match(
    /\b(add|include|track)\b(?:\s+\w+){0,3}\s+\b(weather )?\blocation\b\s+(.+)$/i
  );
  if (addLocationMatch) {
    const location = normalizeLocationName(addLocationMatch[3] ?? '');
    if (!location) {
      return { handled: true, response: 'I could not parse the location name. Try: "add weather location Paris".' };
    }
    const current = await getWeatherLocations();
    if (current.find((item) => item.toLowerCase() === location.toLowerCase())) {
      return { handled: true, response: `${location} is already in your weather locations.` };
    }
    if (current.length >= 5) {
      return { handled: true, response: 'You already have 5 weather locations. Remove one first.' };
    }
    await setWeatherLocations([...current, location]);
    return { handled: true, response: `Added ${location} to weather locations.` };
  }

  const removeLocationMatch = normalized.match(
    /\b(remove|delete)\b(?:\s+\w+){0,3}\s+\b(weather )?\blocation\b\s+(.+)$/i
  );
  if (removeLocationMatch) {
    const location = normalizeLocationName(removeLocationMatch[3] ?? '');
    const current = await getWeatherLocations();
    const next = current.filter((item) => item.toLowerCase() !== location.toLowerCase());
    if (next.length === current.length) {
      return { handled: true, response: `${location} is not currently in your weather locations.` };
    }
    await setWeatherLocations(next);
    return { handled: true, response: `Removed ${location} from weather locations.` };
  }

  // --- Commute route ---
  const clearRouteIntent =
    /\b(clear|remove|delete)\b/.test(normalized) &&
    /\b(commute|route)\b/.test(normalized);
  if (clearRouteIntent) {
    await setCommuteRoute(null);
    return { handled: true, response: 'Commute route cleared.' };
  }

  const setRouteMatch = normalized.match(/\b(set|change|update)\b.*\broute\b.*\bfrom\b\s+(.+?)\s+\bto\b\s+(.+)$/i);
  if (setRouteMatch) {
    const origin = normalizeLocationName(setRouteMatch[2] ?? '');
    const destination = normalizeLocationName(setRouteMatch[3] ?? '');
    if (!origin || !destination) {
      return { handled: true, response: 'I could not parse your route. Try: "set commute route from Ljubljana to Kranj".' };
    }
    await setCommuteRoute({ origin, destination });
    return { handled: true, response: `Commute route set: ${origin} -> ${destination}.` };
  }

  // --- Widget enable/disable ---
  const widgetToggleMatch = /\b(enable|disable|turn on|turn off|show|hide)\b/.test(normalized) &&
    /\b(widget|briefing|pulse|signals|news|email|tasks|messages|social|finance|knowledge|learning|career|productivity|recommendations|quote|fact|morning|daily)\b/.test(normalized);
  if (widgetToggleMatch) {
    const wantEnabled = /\b(enable|turn on|show|activate)\b/.test(normalized);
    const wantDisabled = /\b(disable|turn off|hide|deactivate)\b/.test(normalized);
    if (wantEnabled || wantDisabled) {
      const widgetKey = resolveWidgetKey(normalized);
      if (widgetKey) {
        const layout = await getWidgetLayoutPreferences();
        const targetValue = wantEnabled;
        if (layout[widgetKey] === targetValue) {
          const displayName = WIDGET_DISPLAY_NAMES[widgetKey];
          return { handled: true, response: `${displayName} widget is already ${targetValue ? 'enabled' : 'disabled'}.` };
        }
        const next = { ...layout, [widgetKey]: targetValue };
        await setWidgetLayoutPreferences(next);
        const displayName = WIDGET_DISPLAY_NAMES[widgetKey];
        return { handled: true, response: `Done. ${displayName} widget is now ${targetValue ? 'enabled' : 'disabled'}.` };
      }
    }
  }

  // --- Widget reorder ---
  const widgetMoveMatch = normalized.match(
    /\b(move)\b\s+(.+?)\s+\b(up|down|to top|to bottom)\b/
  );
  if (widgetMoveMatch) {
    const widgetText = widgetMoveMatch[2] ?? '';
    const direction = widgetMoveMatch[3] ?? '';
    const widgetKey = resolveWidgetKey(widgetText);
    if (widgetKey) {
      const order = await getWidgetOrderPreferences();
      const currentIndex = order.indexOf(widgetKey);
      if (currentIndex < 0) {
        return { handled: true, response: `Could not find ${WIDGET_DISPLAY_NAMES[widgetKey]} in widget order.` };
      }
      let targetIndex: number;
      if (direction === 'to top') {
        targetIndex = 0;
      } else if (direction === 'to bottom') {
        targetIndex = order.length - 1;
      } else if (direction === 'up') {
        targetIndex = Math.max(0, currentIndex - 1);
      } else {
        targetIndex = Math.min(order.length - 1, currentIndex + 1);
      }
      if (targetIndex === currentIndex) {
        return { handled: true, response: `${WIDGET_DISPLAY_NAMES[widgetKey]} is already at that position.` };
      }
      const next = [...order];
      next.splice(currentIndex, 1);
      next.splice(targetIndex, 0, widgetKey);
      await setWidgetOrderPreferences(next);
      return { handled: true, response: `Moved ${WIDGET_DISPLAY_NAMES[widgetKey]} ${direction}.` };
    }
  }

  // --- Portfolio add/remove ---
  const addPortfolioMatch = normalized.match(
    /\b(add)\b\s+([A-Za-z.]{1,10})\s+(?:to\s+)?(?:my\s+)?(?:portfolio|stocks?|assets?|watchlist)/
  ) ?? normalized.match(
    /\b(add)\b\s+(?:to\s+)?(?:my\s+)?(?:portfolio|stocks?|assets?|watchlist)\s+([A-Za-z.]{1,10})/
  );
  if (addPortfolioMatch) {
    const symbol = (addPortfolioMatch[2] ?? '').trim().toUpperCase();
    if (symbol && symbol.length >= 1 && symbol.length <= 10) {
      const current = await getSelectedPortfolioSymbols();
      if (current.find((s) => s === symbol)) {
        return { handled: true, response: `${symbol} is already in your portfolio.` };
      }
      if (current.length >= 20) {
        return { handled: true, response: 'You already have 20 assets in your portfolio. Remove one first.' };
      }
      await setSelectedPortfolioSymbols([...current, symbol]);
      return { handled: true, response: `Added ${symbol} to your portfolio.` };
    }
  }

  const removePortfolioMatch = normalized.match(
    /\b(remove|delete)\b\s+([A-Za-z.]{1,10})\s+(?:from\s+)?(?:my\s+)?(?:portfolio|stocks?|assets?|watchlist)/
  ) ?? normalized.match(
    /\b(remove|delete)\b\s+(?:from\s+)?(?:my\s+)?(?:portfolio|stocks?|assets?|watchlist)\s+([A-Za-z.]{1,10})/
  );
  if (removePortfolioMatch) {
    const symbol = (removePortfolioMatch[2] ?? '').trim().toUpperCase();
    if (symbol) {
      const current = await getSelectedPortfolioSymbols();
      const next = current.filter((s) => s !== symbol);
      if (next.length === current.length) {
        return { handled: true, response: `${symbol} is not in your portfolio.` };
      }
      await setSelectedPortfolioSymbols(next);
      return { handled: true, response: `Removed ${symbol} from your portfolio.` };
    }
  }

  // --- Theme ---
  const themeMatch = normalized.match(
    /\b(set|change|switch|use)\b.*\b(dark|light|system)\b.*\b(theme|mode)\b/
  ) ?? normalized.match(
    /\b(set|change|switch|use)\b.*\b(theme|mode)\b.*\b(dark|light|system)\b/
  );
  if (themeMatch) {
    const themeWord = [themeMatch[2], themeMatch[3]].find((w) => w === 'dark' || w === 'light' || w === 'system');
    if (themeWord === 'dark' || themeWord === 'light' || themeWord === 'system') {
      await setAppTheme(themeWord);
      const label = themeWord.charAt(0).toUpperCase() + themeWord.slice(1);
      return { handled: true, response: `Done. Theme set to ${label}.` };
    }
  }
  // Simple theme shortcuts
  if (/\b(dark mode|dark theme)\b/.test(normalized) && /\b(enable|set|switch|turn on|activate|use)\b/.test(normalized)) {
    await setAppTheme('dark');
    return { handled: true, response: 'Done. Theme set to Dark.' };
  }
  if (/\b(light mode|light theme)\b/.test(normalized) && /\b(enable|set|switch|turn on|activate|use)\b/.test(normalized)) {
    await setAppTheme('light');
    return { handled: true, response: 'Done. Theme set to Light.' };
  }

  // --- Language ---
  const languageMatch = normalized.match(
    /\b(set|change|switch)\b.*\blanguage\b.*?\bto\b\s+(.+?)(?:\s*[.!]?\s*$)/
  ) ?? normalized.match(
    /\b(set|change|switch)\b.*\bto\b\s+(.+?)\s*\blanguage\b/
  );
  if (languageMatch) {
    const langText = (languageMatch[2] ?? '').trim();
    const langCode = resolveLanguageCode(langText);
    if (langCode) {
      await applyLanguagePreference(langCode);
      const label = LANGUAGE_LABELS[langCode as keyof typeof LANGUAGE_LABELS] ?? langCode;
      return { handled: true, response: `Done. Language changed to ${label}.` };
    }
    return { handled: true, response: `I don't recognize that language. Supported: ${APP_LANGUAGE_OPTIONS.join(', ')}.` };
  }

  // --- Digest schedule enable/disable ---
  const scheduleToggleMatch = normalized.match(
    /\b(enable|disable|turn on|turn off)\b.*\b(morning|midday|evening)\b/
  );
  if (scheduleToggleMatch) {
    const wantEnabled = /\b(enable|turn on)\b/.test(normalized);
    const scheduleKeyword = scheduleToggleMatch[2] ?? '';
    const schedule = await getDigestSchedule();
    const targetItem = schedule.find((item) =>
      item.name.toLowerCase().includes(scheduleKeyword)
    );
    if (targetItem) {
      if (targetItem.enabled === wantEnabled) {
        return { handled: true, response: `${targetItem.name} is already ${wantEnabled ? 'enabled' : 'disabled'}.` };
      }
      const next = schedule.map((item) =>
        item.id === targetItem.id ? { ...item, enabled: wantEnabled } : item
      );
      await setDigestSchedule(next);
      return { handled: true, response: `Done. ${targetItem.name} is now ${wantEnabled ? 'enabled' : 'disabled'}.` };
    }
  }

  // --- News category quantity ---
  const newsCategoryMatch = normalized.match(
    /\b(set|change)\b.*\b(\w+)\b.*\b(news|category|quantity)\b.*?\b(\d+)\b/
  ) ?? normalized.match(
    /\b(set|change)\b.*\b(news|category)\b.*\b(\w+)\b.*?\b(\d+)\b/
  );
  if (newsCategoryMatch) {
    const quantityStr = newsCategoryMatch[4] ?? '';
    const quantity = parseInt(quantityStr, 10);
    const categoryId = resolveNewsCategoryId(normalized);
    if (categoryId && Number.isFinite(quantity)) {
      const categories = await getNewsCategoryPreferences();
      const target = categories.find((c) => c.id === categoryId);
      if (target) {
        const clampedQuantity = Math.max(0, Math.min(target.max, quantity));
        const next = categories.map((c) =>
          c.id === categoryId ? { ...c, quantity: clampedQuantity } : c
        );
        await setNewsCategoryPreferences(next);
        return { handled: true, response: `Done. ${target.name} news quantity set to ${clampedQuantity}.` };
      }
    }
  }

  // --- Social pulse counts ---
  const socialCountMatch = normalized.match(
    /\b(set|change)\b.*\b(twitter|x|linkedin)\b.*?\b(\d+)\b/
  );
  if (socialCountMatch) {
    const platform = (socialCountMatch[2] ?? '').toLowerCase();
    const count = parseInt(socialCountMatch[3] ?? '', 10);
    if (Number.isFinite(count)) {
      const current = await getSocialPulsePreferences();
      const clamped = Math.max(0, Math.min(5, count));
      if (platform === 'twitter' || platform === 'x') {
        await setSocialPulsePreferences({ ...current, twitterCount: clamped });
        return { handled: true, response: `Done. Twitter/X social pulse count set to ${clamped}.` };
      }
      if (platform === 'linkedin') {
        await setSocialPulsePreferences({ ...current, linkedinCount: clamped });
        return { handled: true, response: `Done. LinkedIn social pulse count set to ${clamped}.` };
      }
    }
  }

  // --- Quote/Fact counts ---
  const quoteFactMatch = normalized.match(
    /\b(set|change)\b.*\b(quotes?|facts?)\b.*?\bto\b\s*(\d+)/
  ) ?? normalized.match(
    /\b(set|change)\b.*\b(quotes?|facts?)\b.*?\b(\d+)\b/
  );
  if (quoteFactMatch) {
    const type = (quoteFactMatch[2] ?? '').toLowerCase();
    const count = parseInt(quoteFactMatch[3] ?? '', 10);
    if (Number.isFinite(count)) {
      const current = await getQuoteFactPreferences();
      const clamped = Math.max(0, Math.min(10, count));
      if (type.startsWith('quote')) {
        await setQuoteFactPreferences({ ...current, quotesPerDay: clamped });
        return { handled: true, response: `Done. Quotes per day set to ${clamped}.` };
      }
      if (type.startsWith('fact')) {
        await setQuoteFactPreferences({ ...current, factsPerDay: clamped });
        return { handled: true, response: `Done. Facts per day set to ${clamped}.` };
      }
    }
  }

  // --- Profile name ---
  const nameMatch = normalized.match(
    /\b(change|set|update)\b.*\b(my\s+)?(name|display\s*name)\b.*?\bto\b\s+(.+?)(?:\s*[.!]?\s*$)/
  );
  if (nameMatch) {
    const newName = (nameMatch[4] ?? '').trim();
    if (newName.length >= 2) {
      const titleCased = newName
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      await updateCurrentUserProfile({ fullName: titleCased });
      return { handled: true, response: `Done. Your display name is now "${titleCased}".` };
    }
    return { handled: true, response: 'Name must be at least 2 characters. Try: "change my name to Filip".' };
  }

  // --- Utility/social toggles ---
  const utilityToggleMatch = /\b(enable|disable|turn on|turn off)\b/.test(normalized);
  if (utilityToggleMatch) {
    const toggleKey = resolveUtilityToggle(normalized);
    if (toggleKey) {
      const wantEnabled = /\b(enable|turn on)\b/.test(normalized);
      const current = await getUtilitySocialPreferences();
      if (current[toggleKey] === wantEnabled) {
        const label = Object.entries(UTILITY_TOGGLE_MAP).find(([, v]) => v === toggleKey)?.[0] ?? toggleKey;
        return { handled: true, response: `${label.charAt(0).toUpperCase() + label.slice(1)} is already ${wantEnabled ? 'enabled' : 'disabled'}.` };
      }
      await setUtilitySocialPreferences({ ...current, [toggleKey]: wantEnabled });
      const label = Object.entries(UTILITY_TOGGLE_MAP).find(([, v]) => v === toggleKey)?.[0] ?? toggleKey;
      return { handled: true, response: `Done. ${label.charAt(0).toUpperCase() + label.slice(1)} is now ${wantEnabled ? 'enabled' : 'disabled'}.` };
    }
  }

  // --- Generic settings help ---
  const settingsRelated = /\b(setting|settings|preference|preferences|config|configuration)\b/.test(normalized);
  if (settingsRelated) {
    return { handled: true, response: SETTINGS_HELP_TEXT };
  }

  return { handled: false };
}

async function buildDigestSummary(): Promise<string> {
  const [signals, tasks, wisdom, fact] = await Promise.all([
    fetchDigestSignals('Digest').catch(() => []),
    fetchUpcomingTasks(3).catch(() => []),
    fetchDailyWisdom().catch(() => null),
    fetchRandomFact().catch(() => null),
  ]);
  const lines: string[] = ['Daily Digest snapshot:'];
  lines.push(
    `- News: ${
      signals.length > 0
        ? signals.slice(0, 3).map((item) => item.title).join(' | ')
        : 'No news signals available'
    }`
  );
  lines.push(
    `- Tasks: ${
      tasks.length > 0
        ? tasks.slice(0, 3).map((item) => (item.time ? `${item.time} ${item.title}` : item.title)).join(' | ')
        : 'No tasks available'
    }`
  );
  if (wisdom) {
    lines.push(`- Wisdom: "${wisdom.quote}" — ${wisdom.author}`);
  }
  if (fact) {
    lines.push(`- Fact: ${fact.title}: ${fact.body}`);
  }
  return lines.join('\n');
}

async function handleDigestIntent(message: string): Promise<BriSettingsActionResult> {
  const normalized = message.trim().toLowerCase();
  if (!normalized) return { handled: false };

  const asksDigest = /\b(show|read|view|check|list|give)\b/.test(normalized) && /\b(digest|daily digest|home)\b/.test(normalized);
  if (asksDigest) {
    return { handled: true, response: await buildDigestSummary() };
  }

  if (/\b(news|headlines|signals)\b/.test(normalized)) {
    const signals = await fetchDigestSignals('Digest').catch(() => []);
    const messageText =
      signals.length > 0
        ? `News:\n${signals
            .slice(0, 5)
            .map((item, index) => `${index + 1}. ${item.title}${item.description ? ` — ${item.description}` : ''}`)
            .join('\n')}`
        : 'News is currently unavailable.';
    return { handled: true, response: messageText };
  }

  if (/\b(weather)\b/.test(normalized)) {
    const locations = await getWeatherLocations().catch(() => []);
    const weather = await Promise.all(
      locations.slice(0, 5).map(async (location) => {
        try {
          const current = await fetchAggregatedWeather(location);
          return `${current.location}: ${current.temp}°${current.unit}, ${current.condition}`;
        } catch {
          return null;
        }
      })
    );
    const filtered = weather.filter((item): item is string => Boolean(item));
    return {
      handled: true,
      response: filtered.length > 0 ? `Weather:\n${filtered.join('\n')}` : 'Weather data is currently unavailable.',
    };
  }

  if (/\b(task|tasks|schedule|calendar)\b/.test(normalized)) {
    const tasks = await fetchUpcomingTasks(5).catch(() => []);
    const messageText =
      tasks.length > 0
        ? `Upcoming tasks:\n${tasks
            .map((item, index) => `${index + 1}. ${item.time ? `${item.time} ` : ''}${item.title}`)
            .join('\n')}`
        : 'No upcoming tasks available.';
    return { handled: true, response: messageText };
  }

  if (/\b(wisdom|quote)\b/.test(normalized)) {
    const wisdom = await fetchDailyWisdom().catch(() => null);
    return {
      handled: true,
      response: wisdom ? `"${wisdom.quote}" — ${wisdom.author} (${wisdom.category})` : 'Daily wisdom is unavailable right now.',
    };
  }

  if (/\b(fact|facts)\b/.test(normalized)) {
    const fact = await fetchRandomFact().catch(() => null);
    return {
      handled: true,
      response: fact ? `${fact.title}: ${fact.body}` : 'Random facts are unavailable right now.',
    };
  }

  if (/\b(finance|portfolio|market|stocks|crypto)\b/.test(normalized)) {
    const symbols = await getSelectedPortfolioSymbols().catch(() => []);
    const snapshot = await fetchMarketSnapshot(symbols).catch(() => null);
    return {
      handled: true,
      response: snapshot
        ? `Finance:\n${snapshot.total}\n${snapshot.stocks.map((s) => `${s.name}: ${s.change}`).join('\n')}`
        : 'Finance data is unavailable right now.',
    };
  }

  if (/\b(recommendation|recommendations|just for you)\b/.test(normalized)) {
    const recommendations = await fetchRecommendations().catch(() => []);
    return {
      handled: true,
      response:
        recommendations.length > 0
          ? `Recommendations:\n${recommendations
              .slice(0, 5)
              .map((item, index) => `${index + 1}. ${item.title}`)
              .join('\n')}`
          : 'Recommendations are unavailable right now.',
    };
  }

  if (/\b(social)\b/.test(normalized)) {
    const social = await fetchSocialPulse().catch(() => null);
    return {
      handled: true,
      response: social
        ? `Social pulse:\n- ${social.twitter.author}: ${social.twitter.text}\n- ${social.linkedin.author}: ${social.linkedin.text}`
        : 'Social updates are unavailable right now.',
    };
  }

  if (/\b(email|emails|inbox)\b/.test(normalized)) {
    const emails = await fetchConnectedEmails(5).catch(() => []);
    return {
      handled: true,
      response:
        emails.length > 0
          ? `Email summaries:\n${emails
              .map((item, index) => `${index + 1}. ${item.sender}: ${item.title}`)
              .join('\n')}`
          : 'No connected email summaries available.',
    };
  }

  if (/\b(unread|message|messages|messenger|slack)\b/.test(normalized)) {
    const items = await fetchUnreadMessages(5).catch(() => []);
    return {
      handled: true,
      response:
        items.length > 0
          ? `Unread messages:\n${items
              .map((item, index) => `${index + 1}. ${item.platform} • ${item.sender}: ${item.preview}`)
              .join('\n')}`
          : 'No unread messages found from connected providers.',
    };
  }

  if (/\b(learning|knowledge|career|productivity)\b/.test(normalized)) {
    const content = await fetchFocusDrivenContent().catch(() => null);
    return {
      handled: true,
      response: content
        ? `Knowledge & learning:\n- ${content.book.title}\nCareer & productivity:\n- ${content.careerTip.title}`
        : 'Learning and career content is unavailable right now.',
    };
  }

  if (/\b(digest|news|weather|task|fact|wisdom|finance|recommendation|social|email|message|learning|career)\b/.test(normalized)) {
    return { handled: true, response: DIGEST_HELP_TEXT };
  }

  return { handled: false };
}

const BRI_CAPABILITIES_TEXT =
  'Here is everything I can do for you in this app:\n\n' +
  '📰 Digest & Content\n' +
  '• Show your daily digest, news, weather, tasks, quotes, facts, finance, recommendations, social updates, emails, unread messages, and learning content\n' +
  '• "show my digest", "show news", "show weather", "show finance"\n\n' +
  '⚙️ Settings Management\n' +
  '• Enable/disable any widget: "disable finance widget", "enable daily fact"\n' +
  '• Reorder widgets: "move finance up", "move news to top"\n' +
  '• Add/remove portfolio assets: "add TSLA to portfolio", "remove AAPL"\n' +
  '• Change temperature unit: "set temperature to celsius"\n' +
  '• Add/remove weather locations: "add weather location Paris"\n' +
  '• Set commute route: "set route from Ljubljana to Kranj"\n' +
  '• Switch theme: "set dark mode", "use light theme"\n' +
  '• Change language: "change language to Croatian"\n' +
  '• Toggle digest schedules: "disable evening recap"\n' +
  '• Adjust news quantities: "set technology news to 5"\n' +
  '• Set quote/fact counts: "set quotes per day to 3"\n' +
  '• Adjust social feed: "set twitter count to 2"\n' +
  '• Update your name: "change my name to Filip"\n' +
  '• Toggle utility features: "disable daily job tips"\n' +
  '• View all settings: "show my settings"\n\n' +
  '💬 General AI Assistant\n' +
  '• Answer any question on any topic\n' +
  '• Help with coding, writing, planning, learning, and daily decisions\n' +
  '• Explain concepts, create plans, give recommendations\n\n' +
  '🎤 Voice & Media\n' +
  '• Voice input via microphone\n' +
  '• Text-to-speech on any response (tap the speaker icon)\n' +
  '• Attach images to the conversation';

function handleCapabilitiesIntent(message: string): BriSettingsActionResult {
  const normalized = message.trim().toLowerCase();
  const asksCapabilities =
    (/\b(what|tell me|list|show)\b/.test(normalized) &&
      /\b(can you|you can|capable|features|abilities|do you do|you do|things you)\b/.test(normalized)) ||
    (/\b(what|tell)\b/.test(normalized) &&
      /\b(all|everything)\b/.test(normalized) &&
      /\b(can|do|able)\b/.test(normalized)) ||
    (/\b(help|how)\b/.test(normalized) &&
      /\b(can you|you help|use you)\b/.test(normalized)) ||
    /\b(što (sve )?(možeš|znaš|radiš))\b/.test(normalized) ||
    /\b(što sve možeš)\b/.test(normalized) ||
    /\b(what are your features)\b/.test(normalized) ||
    /\b(capabilities)\b/.test(normalized);

  if (!asksCapabilities) {
    return { handled: false };
  }

  return { handled: true, response: BRI_CAPABILITIES_TEXT };
}

async function handleAccessIntent(message: string): Promise<BriSettingsActionResult> {
  const normalized = message.trim().toLowerCase();
  if (!normalized) {
    return { handled: false };
  }

  const asksAboutAccess =
    /\b(access|pristup|context|kontekst|settings|postavk|preferences|preferenc|selected|odabran|picked|izabran|podatk|data|stvari|sadrzaj|sadržaj|odabir|izbor)\b/.test(
      normalized
    ) &&
    /\b(you|bri|ti|imas|imaš|nemas|nemaš|have|vidiš|vidis|see|know|znas|znaš|koristiš|koristis|moj|moja|moje|mojima|naš|naša|naše)\b/.test(
      normalized
    );

  const directAccessQuestion =
    /(nemas|nemaš).*pristup/.test(normalized) ||
    /imas.*pristup/.test(normalized) ||
    /imaš.*pristup/.test(normalized) ||
    /vidi[sš].*odabran/.test(normalized) ||
    /koristi[sš].*postavk/.test(normalized);

  if (!asksAboutAccess && !directAccessQuestion) {
    return { handled: false };
  }

  const language = (await getLanguage().catch(() => 'en')) ?? 'en';
  const context = await buildFrontendContext().catch(() => null);
  if (!context?.settings) {
    return { handled: true, response: getAccessHelpText(language) };
  }

  const settings = context.settings;
  const isHr = usesCroatianLanguage(language);
  const details = [
    getAccessHelpText(language),
    settings.activeNewsCategories?.length
      ? isHr
        ? `Aktivne kategorije vijesti: ${settings.activeNewsCategories
            .map((item) => `${item.name} (${item.quantity})`)
            .join(', ')}.`
        : `Active news categories: ${settings.activeNewsCategories
            .map((item) => `${item.name} (${item.quantity})`)
            .join(', ')}.`
      : isHr
        ? 'Trenutno nema aktivnih kategorija vijesti.'
        : 'No active news categories are currently selected.',
    settings.focusAreas?.length
      ? isHr
        ? `Područja fokusa: ${settings.focusAreas.join(', ')}.`
        : `Focus areas: ${settings.focusAreas.join(', ')}.`
      : '',
    settings.focusSubcategories?.length
      ? isHr
        ? `Uže teme fokusa: ${settings.focusSubcategories.join(', ')}.`
        : `Focus subcategories: ${settings.focusSubcategories.join(', ')}.`
      : '',
    settings.quoteCategories?.length
      ? isHr
        ? `Kategorije citata: ${settings.quoteCategories.join(', ')} (${settings.quoteCount ?? 0}/dan).`
        : `Quote categories: ${settings.quoteCategories.join(', ')} (${settings.quoteCount ?? 0}/day).`
      : '',
    settings.factCategories?.length
      ? isHr
        ? `Kategorije činjenica: ${settings.factCategories.join(', ')} (${settings.factCount ?? 0}/dan).`
        : `Fact categories: ${settings.factCategories.join(', ')} (${settings.factCount ?? 0}/day).`
      : '',
    settings.portfolioSymbols?.length
      ? isHr
        ? `Praćena imovina: ${settings.portfolioSymbols.join(', ')}.`
        : `Tracked assets: ${settings.portfolioSymbols.join(', ')}.`
      : '',
    context.weather?.length
      ? isHr
        ? `Vrijeme: ${context.weather.map((item) => `${item.location} ${item.temp}°${item.unit}`).join(', ')}.`
        : `Weather: ${context.weather.map((item) => `${item.location} ${item.temp}°${item.unit}`).join(', ')}.`
      : '',
    context.signals?.length
      ? isHr
        ? `Trenutne vijesti na Homeu: ${context.signals.map((item) => item.title).join(' | ')}.`
        : `Current Home digest signals: ${context.signals.map((item) => item.title).join(' | ')}.`
      : '',
    context.recommendations?.length
      ? isHr
        ? `Preporuke: ${context.recommendations.map((item) => item.title).join(' | ')}.`
        : `Recommendations: ${context.recommendations.map((item) => item.title).join(' | ')}.`
      : '',
    context.emailSummaries?.length
      ? isHr
        ? `Sažeci e-mailova: ${context.emailSummaries.map((item) => `${item.sender}: ${item.title}`).join(' | ')}.`
        : `Email summaries: ${context.emailSummaries.map((item) => `${item.sender}: ${item.title}`).join(' | ')}.`
      : '',
    context.unreadMessages?.length
      ? isHr
        ? `Nepročitane poruke: ${context.unreadMessages
            .map((item) => `${item.platform}: ${item.sender}`)
            .join(' | ')}.`
        : `Unread messages: ${context.unreadMessages
            .map((item) => `${item.platform}: ${item.sender}`)
            .join(' | ')}.`
      : '',
  ].filter(Boolean);

  return {
    handled: true,
    response: details.join(' '),
  };
}

function buildPrompt(
  userMessage: string,
  history: ChatTurn[],
  context?: FrontendBriContext,
  preferredLanguage?: string,
): string {
  const targetLanguage =
    typeof preferredLanguage === 'string' && preferredLanguage.trim().length > 0
      ? preferredLanguage.trim().toLowerCase()
      : 'en';
  const system = [
    'You are Bri, a capable general AI assistant.',
    'You are not limited to digest topics.',
    'Answer any user question helpfully and accurately.',
    'Be concise by default unless the user asks for depth.',
    `Always respond in the user-selected language: ${targetLanguage}.`,
    'You DO have access to the sanitized client context attached below when it is provided.',
    'Do not claim that you lack access to preferences, selected categories, settings, or digest content if that information is present in the context.',
    'Never expose secrets, email addresses, raw tokens, or user IDs.',
  ].join(' ');

  const normalizedHistory = history
    .filter((item) => item.content.trim().length > 0 && item.role !== 'system')
    .slice(-8);

  const historyText = normalizedHistory
    .map((item) => `${item.role === 'assistant' ? 'Assistant' : 'User'}: ${item.content}`)
    .join('\n');

  return [
    `System: ${system}`,
    context ? `Client context (sanitized): ${JSON.stringify(context)}` : '',
    historyText ? `Conversation:\n${historyText}` : '',
    `User: ${userMessage}`,
    'Assistant:',
  ]
    .filter(Boolean)
    .join('\n\n');
}

function cleanModelResponse(text: string): string {
  return text
    .replace(/^assistant:\s*/i, '')
    .replace(/^bri:\s*/i, '')
    .trim();
}

function stripMarkdownCodeFences(text: string): string {
  return text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function extractFirstJsonObject(text: string): string | null {
  const cleaned = stripMarkdownCodeFences(text);
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    return null;
  }
  return cleaned.slice(start, end + 1);
}

function parseBriWeatherAggregate(text: string): BriWeatherAggregate | null {
  const jsonText = extractFirstJsonObject(text);
  if (!jsonText) {
    return null;
  }

  try {
    const parsed = JSON.parse(jsonText) as Partial<BriWeatherAggregate>;
    if (
      typeof parsed.averageTempC !== 'number' ||
      !Number.isFinite(parsed.averageTempC) ||
      typeof parsed.condition !== 'string'
    ) {
      return null;
    }
    return {
      averageTempC: parsed.averageTempC,
      condition: parsed.condition.trim(),
    };
  } catch {
    return null;
  }
}

function buildWeatherAggregationPrompt(
  location: string,
  observations: BriWeatherObservation[]
): string {
  return [
    'You are Bri, a weather aggregation assistant.',
    `Location: ${location}.`,
    `Observations: ${JSON.stringify(observations)}.`,
    'Task:',
    '1) Calculate arithmetic mean of all available tempC values.',
    '2) Determine consensus weather condition by majority over semantically equivalent labels.',
    '3) Normalize condition to one of: Clear, Partly Cloudy, Cloudy, Rain, Snow, Fog, Thunderstorm, Variable.',
    'Respond with STRICT JSON only:',
    '{"averageTempC": number, "condition": string}',
  ].join('\n');
}

async function callFreeModel(
  userMessage: string,
  history: ChatTurn[],
  context?: FrontendBriContext,
): Promise<string | null> {
  const language = await getLanguage().catch(() => null);
  const prompt = buildPrompt(userMessage, history, context, language ?? 'en');

  try {
    const response = await fetch(
      `${FREE_LLM_BASE}/${encodeURIComponent(prompt)}?model=${encodeURIComponent(FREE_LLM_MODEL)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'text/plain',
        },
      }
    );

    if (!response.ok) return null;

    const text = (await response.text()).trim();
    if (text.length === 0) return null;

    const cleaned = cleanModelResponse(text);
    return cleaned.length > 0 ? cleaned : null;
  } catch {
    return null;
  }
}

async function callBackend(
  userMessage: string,
  token: string | null,
  history: ChatTurn[] = [],
  context?: FrontendBriContext,
): Promise<string | null> {
  if (!API_BASE_URL) {
    return null;
  }

  try {
    const response = await postJson<ChatApiResponse>(`${API_BASE_URL}/chat/bri`, {
      message: userMessage,
      history,
      context,
    }, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (response.message && response.message.trim().length > 0) {
      return response.message.trim();
    }
  } catch {
    return null;
  }

  return null;
}

export async function aggregateWeatherWithBri(
  location: string,
  observations: BriWeatherObservation[]
): Promise<BriWeatherAggregate | null> {
  if (observations.length === 0) {
    return null;
  }

  const prompt = buildWeatherAggregationPrompt(location, observations);

  try {
    const response = await fetch(
      `${FREE_LLM_BASE}/${encodeURIComponent(prompt)}?model=${encodeURIComponent(FREE_LLM_MODEL)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'text/plain',
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    const text = (await response.text()).trim();
    if (text.length === 0) {
      return null;
    }

    return parseBriWeatherAggregate(text);
  } catch {
    return null;
  }
}

async function buildFrontendContext(): Promise<FrontendBriContext> {
  const profile = await getCurrentUserProfile();
  const userName = getPreferredDisplayName(profile);

  const [
    locations,
    signals,
    tasks,
    temperatureUnit,
    commuteRoute,
    digestSchedule,
    integrations,
    language,
    newsCategories,
    focusAreas,
    quoteFactPreferences,
    portfolioSymbols,
    socialPulsePreferences,
    widgetLayout,
    recommendations,
    socialPulse,
    emailSummaries,
    unreadMessages,
    wisdom,
    fact,
    learning,
  ] = await Promise.all([
    getWeatherLocations(),
    fetchDigestSignals('Digest'),
    fetchUpcomingTasks(3),
    getTemperatureUnit(),
    getCommuteRoute(),
    getDigestSchedule(),
    getIntegrationConnections(),
    getLanguage().catch(() => 'en'),
    getNewsCategoryPreferences().catch(() => []),
    getFocusAreaSelections().catch(() => ({ selectedAreaIds: [], selectedSubcategoryIds: [] })),
    getQuoteFactPreferences().catch(() => ({
      quoteCategories: [],
      factCategories: [],
      quotesPerDay: 0,
      factsPerDay: 0,
    })),
    getSelectedPortfolioSymbols().catch(() => []),
    getSocialPulsePreferences().catch(() => ({ twitterCount: 0, linkedinCount: 0 })),
    getWidgetLayoutPreferences().catch(() => ({})),
    fetchRecommendations().catch(() => []),
    fetchSocialPulse().catch(() => null),
    fetchConnectedEmails(3).catch(() => []),
    fetchUnreadMessages(3).catch(() => []),
    fetchDailyWisdom().catch(() => null),
    fetchRandomFact().catch(() => null),
    fetchFocusDrivenContent().catch(() => null),
  ]);

  const finance = await fetchMarketSnapshot(portfolioSymbols).catch(() => null);

  const weather = await Promise.all(
    locations.slice(0, 3).map(async (location) => {
      try {
        const current = await fetchAggregatedWeather(location);
        return {
          location: current.location,
          condition: current.condition,
          temp: current.temp,
          unit: current.unit,
        };
      } catch {
        return null;
      }
    })
  );

  return {
    userName,
    weather: weather.filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)),
    signals: signals.slice(0, 3).map((item) => ({
      title: item.title,
      summary: item.description,
    })),
    tasks: tasks.slice(0, 3).map((item) => ({
      title: item.title,
      time: item.time,
    })),
    digestTab: 'Digest',
    finance: finance
      ? {
          total: finance.total,
          change: finance.change,
          stocks: finance.stocks.slice(0, 3),
        }
      : undefined,
    recommendations: recommendations.slice(0, 3).map((item) => ({
      title: item.title,
      summary: item.subtitle,
    })),
    socialPulse: socialPulse
      ? {
          twitter: socialPulse.twitterItems.slice(0, 3).map((item) => ({
            author: item.author,
            text: item.text,
            time: item.time,
          })),
          linkedin: socialPulse.linkedinItems.slice(0, 3).map((item) => ({
            author: item.author,
            text: item.text,
            time: item.time,
          })),
        }
      : undefined,
    emailSummaries: emailSummaries.slice(0, 3).map((item) => ({
      sender: item.sender,
      title: item.title,
    })),
    unreadMessages: unreadMessages.slice(0, 3).map((item) => ({
      platform: item.platform,
      sender: item.sender,
      preview: item.preview,
    })),
    wisdom: wisdom
      ? {
          quote: wisdom.quote,
          author: wisdom.author,
          category: wisdom.category,
        }
      : null,
    fact: fact
      ? {
          title: fact.title,
          body: fact.body,
        }
      : null,
    learning: learning
      ? {
          bookTitle: learning.book.title,
          careerTipTitle: learning.careerTip.title,
        }
      : null,
    settings: {
      language: language ?? 'en',
      temperatureUnit,
      weatherLocations: locations.slice(0, 5),
      commuteRouteConfigured: Boolean(commuteRoute),
      digestSchedule: digestSchedule.map((item) => ({
        name: item.name,
        time: item.time,
        enabled: item.enabled,
      })),
      integrations: {
        gmail: Boolean(integrations.gmail?.connected),
        outlook: Boolean(integrations.outlook?.connected),
        slack: Boolean(integrations.slack?.connected),
        messenger: Boolean(integrations.messenger?.connected),
      },
      activeNewsCategories: newsCategories
        .filter((item) => item.quantity > 0)
        .map((item) => ({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
        })),
      focusAreas: focusAreas.selectedAreaIds,
      focusSubcategories: focusAreas.selectedSubcategoryIds,
      quoteCategories: quoteFactPreferences.quoteCategories,
      factCategories: quoteFactPreferences.factCategories,
      quoteCount: quoteFactPreferences.quotesPerDay,
      factCount: quoteFactPreferences.factsPerDay,
      portfolioSymbols,
      socialPulseCounts: {
        twitter: socialPulsePreferences.twitterCount,
        linkedin: socialPulsePreferences.linkedinCount,
      },
      enabledWidgets: Object.entries(widgetLayout)
        .filter(([, enabled]) => Boolean(enabled))
        .map(([key]) => key),
    },
  };
}

export async function sendBriMessage(
  userMessage: string,
  history: ChatTurn[] = []
): Promise<string> {
  const trimmed = userMessage.trim();
  if (!trimmed) {
    return 'Send any question and I will answer it.';
  }

  const capabilitiesAction = handleCapabilitiesIntent(trimmed);
  if (capabilitiesAction.handled) {
    return capabilitiesAction.response || '';
  }
  const settingsAction: BriSettingsActionResult = await handleSettingsIntent(trimmed).catch(
    () => ({ handled: false })
  );
  if (settingsAction.handled) {
    return settingsAction.response || 'Settings request processed.';
  }
  const digestAction: BriSettingsActionResult = await handleDigestIntent(trimmed).catch(
    () => ({ handled: false })
  );
  if (digestAction.handled) {
    return digestAction.response || 'Digest request processed.';
  }
  const accessAction: BriSettingsActionResult = await handleAccessIntent(trimmed).catch(
    () => ({ handled: false })
  );
  if (accessAction.handled) {
    return accessAction.response || getAccessHelpText(undefined);
  }

  const context = await buildFrontendContext().catch(() => undefined);
  const token = await getCurrentAuthToken();

  if (token) {
    const backendResponse = await callBackend(trimmed, token, history, context);
    if (backendResponse) {
      return backendResponse;
    }
    const freeModelResponse = await callFreeModel(trimmed, history, context);
    if (freeModelResponse) {
      return freeModelResponse;
    }
  } else {
    const freeModelResponse = await callFreeModel(trimmed, history, context);
    if (freeModelResponse) {
      return freeModelResponse;
    }
    const backendResponse = await callBackend(trimmed, token, history, context);
    if (backendResponse) {
      return backendResponse;
    }
  }

  return FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
}
