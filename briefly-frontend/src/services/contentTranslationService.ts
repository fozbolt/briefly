import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';

const CONTENT_TRANSLATION_STORAGE_KEY = 'briefly.i18n.content-pack.v1';
const FREE_LLM_BASE = process.env.EXPO_PUBLIC_FREE_LLM_BASE ?? 'https://text.pollinations.ai';
const FREE_LLM_MODEL = process.env.EXPO_PUBLIC_FREE_LLM_MODEL ?? 'openai-fast';
const CONTENT_TRANSLATION_CHUNK_SIZE = 16;

type StoredContentTranslationPack = {
  language: string;
  translation: Record<string, string>;
  createdAt: string;
};

const LANGUAGE_NAMES: Record<string, string> = {
  hr: 'Croatian',
  de: 'German',
  es: 'Spanish',
  fr: 'French',
  it: 'Italian',
  sl: 'Slovenian',
  pt: 'Portuguese',
  nl: 'Dutch',
  pl: 'Polish',
  cs: 'Czech',
  sv: 'Swedish',
  da: 'Danish',
  fi: 'Finnish',
  tr: 'Turkish',
  ar: 'Arabic',
  hi: 'Hindi',
  ja: 'Japanese',
  ko: 'Korean',
  zh: 'Simplified Chinese',
};

function normalizeLanguageCode(language: string | null | undefined): string {
  if (!language) {
    return 'en';
  }
  const normalized = language.trim().toLowerCase();
  if (!normalized) {
    return 'en';
  }
  return normalized.split(/[-_]/)[0] || 'en';
}

function sanitizeTranslatedValue(value: unknown, fallback: string): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function parseJsonObject(text: string): Record<string, string> | null {
  const trimmed = text.trim();
  const candidates = [trimmed];
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as Record<string, unknown>;
      return Object.fromEntries(
        Object.entries(parsed).map(([key, value]) => [key, String(value ?? '')])
      );
    } catch {
      // Try next candidate.
    }
  }

  return null;
}

function shouldTranslate(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return false;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return false;
  }
  if (/^[\d\s:.,+\-%/]+$/.test(trimmed)) {
    return false;
  }
  if (/^(u\/|@|#)/.test(trimmed)) {
    return false;
  }
  return /[A-Za-z\u00C0-\u024F]/.test(trimmed);
}

async function readStoredPack(): Promise<StoredContentTranslationPack | null> {
  const raw = await storageGetItem(CONTENT_TRANSLATION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<StoredContentTranslationPack>;
    if (
      typeof parsed.language !== 'string' ||
      !parsed.translation ||
      typeof parsed.translation !== 'object'
    ) {
      return null;
    }

    return {
      language: normalizeLanguageCode(parsed.language),
      translation: Object.fromEntries(
        Object.entries(parsed.translation).map(([key, value]) => [key, String(value ?? '')])
      ),
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function writeStoredPack(
  language: string,
  translation: Record<string, string>
): Promise<void> {
  const payload: StoredContentTranslationPack = {
    language,
    translation,
    createdAt: new Date().toISOString(),
  };
  await storageSetItem(CONTENT_TRANSLATION_STORAGE_KEY, JSON.stringify(payload));
}

export async function clearStoredContentTranslationPack(): Promise<void> {
  await storageRemoveItem(CONTENT_TRANSLATION_STORAGE_KEY);
}

async function translateChunk(
  language: string,
  entries: Array<[string, string]>
): Promise<Record<string, string>> {
  const payload = Object.fromEntries(entries.map(([key, value], index) => [`k${index}`, value]));
  const prompt = [
    `Translate the JSON values from English to ${LANGUAGE_NAMES[language] ?? language}.`,
    'Keep every JSON key exactly the same.',
    'Preserve usernames, stock tickers, email addresses, URLs, markdown, subreddit names, emojis, and numeric values when they appear.',
    'Keep the tone natural for app UI content.',
    'Return valid JSON only. No markdown, no explanation.',
    JSON.stringify(payload),
  ].join('\n');

  const response = await fetch(
    `${FREE_LLM_BASE}/${encodeURIComponent(prompt)}?model=${encodeURIComponent(FREE_LLM_MODEL)}`
  );
  if (!response.ok) {
    throw new Error(`Content translation request failed (${response.status})`);
  }

  const text = await response.text();
  const parsed = parseJsonObject(text);
  if (!parsed) {
    throw new Error('Content translation response was not valid JSON');
  }

  return Object.fromEntries(
    entries.map(([key, fallback], index) => [
      key,
      sanitizeTranslatedValue(parsed[`k${index}`], fallback),
    ])
  );
}

export async function translateContentValues(
  language: string,
  values: string[]
): Promise<Record<string, string>> {
  const normalizedLanguage = normalizeLanguageCode(language);
  const uniqueValues = values
    .map((value) => value.trim())
    .filter((value, index, list) => value.length > 0 && list.indexOf(value) === index);

  if (normalizedLanguage === 'en' || uniqueValues.length === 0) {
    return Object.fromEntries(uniqueValues.map((value) => [value, value]));
  }

  const stored = await readStoredPack();
  const baseTranslations =
    stored?.language === normalizedLanguage ? { ...stored.translation } : {};

  if (stored && stored.language !== normalizedLanguage) {
    await clearStoredContentTranslationPack();
  }

  const unresolved = uniqueValues.filter(
    (value) => shouldTranslate(value) && !baseTranslations[value]
  );

  if (unresolved.length > 0) {
    const chunks: Array<Array<[string, string]>> = [];
    for (let index = 0; index < unresolved.length; index += CONTENT_TRANSLATION_CHUNK_SIZE) {
      const slice = unresolved.slice(index, index + CONTENT_TRANSLATION_CHUNK_SIZE);
      chunks.push(slice.map((value) => [value, value] as [string, string]));
    }

    for (const chunk of chunks) {
      try {
        const translated = await translateChunk(normalizedLanguage, chunk);
        Object.assign(baseTranslations, translated);
      } catch {
        Object.assign(baseTranslations, Object.fromEntries(chunk));
      }
    }

    await writeStoredPack(normalizedLanguage, baseTranslations);
  }

  return Object.fromEntries(
    uniqueValues.map((value) => [value, baseTranslations[value] ?? value])
  );
}
