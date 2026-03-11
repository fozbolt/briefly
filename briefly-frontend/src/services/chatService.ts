import { postJson } from './http';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const FREE_LLM_MODEL = process.env.EXPO_PUBLIC_FREE_LLM_MODEL ?? 'openai-fast';
const FREE_LLM_BASE = process.env.EXPO_PUBLIC_FREE_LLM_BASE ?? 'https://text.pollinations.ai';

interface ChatApiResponse {
  message?: string;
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

function buildPrompt(userMessage: string, history: ChatTurn[]): string {
  const system = [
    'You are Bri, a capable general AI assistant.',
    'You are not limited to digest topics.',
    'Answer any user question helpfully and accurately.',
    'Be concise by default unless the user asks for depth.',
  ].join(' ');

  const normalizedHistory = history
    .filter((item) => item.content.trim().length > 0 && item.role !== 'system')
    .slice(-8);

  const historyText = normalizedHistory
    .map((item) => `${item.role === 'assistant' ? 'Assistant' : 'User'}: ${item.content}`)
    .join('\n');

  return [
    `System: ${system}`,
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

async function callFreeModel(userMessage: string, history: ChatTurn[]): Promise<string | null> {
  const prompt = buildPrompt(userMessage, history);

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

async function callBackend(userMessage: string): Promise<string | null> {
  if (!API_BASE_URL) {
    return null;
  }

  try {
    const response = await postJson<ChatApiResponse>(`${API_BASE_URL}/chat/bri`, {
      message: userMessage,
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

export async function sendBriMessage(
  userMessage: string,
  history: ChatTurn[] = []
): Promise<string> {
  const trimmed = userMessage.trim();
  if (!trimmed) {
    return 'Send any question and I will answer it.';
  }

  const freeModelResponse = await callFreeModel(trimmed, history);
  if (freeModelResponse) {
    return freeModelResponse;
  }

  const backendResponse = await callBackend(trimmed);
  if (backendResponse) {
    return backendResponse;
  }

  return FALLBACK_RESPONSES[Math.floor(Math.random() * FALLBACK_RESPONSES.length)];
}
