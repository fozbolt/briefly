import { postJson } from './http';
import { getCurrentAuthToken, getCurrentUserProfile, getPreferredDisplayName } from './authService';
import {
  getCommuteRoute,
  getDigestSchedule,
  getLanguage,
  getSelectedPortfolioSymbols,
  getTemperatureUnit,
  getWeatherLocations,
  setCommuteRoute,
  setTemperatureUnit,
  setWeatherLocations,
  type CommuteRoute,
  type TemperatureUnit,
} from './preferencesService';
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
  settings?: {
    language: string;
    temperatureUnit: TemperatureUnit;
    weatherLocations: string[];
    commuteRouteConfigured: boolean;
    digestSchedule: Array<{ name: string; time: string; enabled: boolean }>;
    integrations: Record<'gmail' | 'outlook' | 'slack' | 'messenger', boolean>;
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

const SETTINGS_HELP_TEXT =
  'You can ask me to change settings like: "set temperature to celsius", "set temperature to fahrenheit", "add weather location Paris", "remove weather location London", "show my settings", "set commute route from A to B", or "clear commute route".';
const DIGEST_HELP_TEXT =
  'You can ask for digest data: "show my digest", "show news", "show weather", "show tasks", "show facts", "show wisdom", "show finance", "show recommendations", "show social", "show emails", "show unread messages", or "show learning".';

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
  const [unit, weatherLocations, commuteRoute, schedule, integrations] = await Promise.all([
    getTemperatureUnit(),
    getWeatherLocations(),
    getCommuteRoute(),
    getDigestSchedule(),
    getIntegrationConnections(),
  ]);
  const activeSchedule = schedule.filter((item) => item.enabled);
  const connectedProviders = (Object.keys(integrations) as Array<keyof typeof integrations>)
    .filter((provider) => integrations[provider]?.connected)
    .join(', ');

  return [
    'Current settings:',
    `- Temperature unit: ${unit === 'C' ? 'Celsius' : 'Fahrenheit'}`,
    `- Weather locations (${weatherLocations.length}/5): ${weatherLocations.join(', ')}`,
    `- Commute route: ${formatCommuteRoute(commuteRoute)}`,
    `- Digest schedule: ${
      activeSchedule.length > 0
        ? activeSchedule.map((item) => `${item.name} (${item.time})`).join(', ')
        : 'all digests disabled'
    }`,
    `- Connected integrations: ${connectedProviders || 'none'}`,
  ].join('\n');
}

async function handleSettingsIntent(message: string): Promise<BriSettingsActionResult> {
  const normalized = message.trim().toLowerCase();
  if (!normalized) return { handled: false };

  const wantsSettingsSummary =
    /\b(show|view|read|check|what are|list)\b/.test(normalized) &&
    /\b(setting|settings|preferences|config)\b/.test(normalized);
  if (wantsSettingsSummary) {
    return { handled: true, response: await buildSettingsSummary() };
  }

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
  context?: FrontendBriContext,
): Promise<string | null> {
  if (!API_BASE_URL) {
    return null;
  }

  try {
    const response = await postJson<ChatApiResponse>(`${API_BASE_URL}/chat/bri`, {
      message: userMessage,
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

  const [locations, signals, tasks, temperatureUnit, commuteRoute, digestSchedule, integrations, language] = await Promise.all([
    getWeatherLocations(),
    fetchDigestSignals('Digest'),
    fetchUpcomingTasks(3),
    getTemperatureUnit(),
    getCommuteRoute(),
    getDigestSchedule(),
    getIntegrationConnections(),
    getLanguage().catch(() => 'en'),
  ]);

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

  const context = await buildFrontendContext().catch(() => undefined);
  const token = await getCurrentAuthToken();

  if (token) {
    const backendResponse = await callBackend(trimmed, token, context);
    if (backendResponse) {
      return backendResponse;
    }
    const freeModelResponse = await callFreeModel(trimmed, history);
    if (freeModelResponse) {
      return freeModelResponse;
    }
  } else {
    const freeModelResponse = await callFreeModel(trimmed, history, context);
    if (freeModelResponse) {
      return freeModelResponse;
    }
    const backendResponse = await callBackend(trimmed, token, context);
    if (backendResponse) {
      return backendResponse;
    }
  }

  return FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
}
