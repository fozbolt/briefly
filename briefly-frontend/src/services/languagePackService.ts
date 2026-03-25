import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';

const LANGUAGE_PACK_STORAGE_KEY = 'briefly.i18n.dynamic-pack.v1';
const FREE_LLM_BASE = process.env.EXPO_PUBLIC_FREE_LLM_BASE ?? 'https://text.pollinations.ai';
const FREE_LLM_MODEL = process.env.EXPO_PUBLIC_FREE_LLM_MODEL ?? 'openai-fast';
const TRANSLATION_CHUNK_SIZE = 45;

type StoredLanguagePack = {
  language: string;
  translation: Record<string, string>;
  createdAt: string;
};

const LANGUAGE_NAMES: Record<string, string> = {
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

function sanitizeTranslatedValue(
  value: unknown,
  fallback: string
): string {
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
      // try next candidate
    }
  }

  return null;
}

async function translateChunk(
  language: string,
  entries: Array<[string, string]>
): Promise<Record<string, string>> {
  const payload = Object.fromEntries(entries);
  const prompt = [
    `Translate the JSON values from English to ${LANGUAGE_NAMES[language] ?? language}.`,
    'Keep every JSON key exactly the same.',
    'Preserve placeholders like {{count}}, punctuation, emoji, markdown, URLs, and numeric values.',
    'Return valid JSON only. No markdown, no explanation.',
    JSON.stringify(payload),
  ].join('\n');

  const response = await fetch(
    `${FREE_LLM_BASE}/${encodeURIComponent(prompt)}?model=${encodeURIComponent(FREE_LLM_MODEL)}`
  );
  if (!response.ok) {
    throw new Error(`Language pack request failed (${response.status})`);
  }

  const text = await response.text();
  const parsed = parseJsonObject(text);
  if (!parsed) {
    throw new Error('Language pack response was not valid JSON');
  }

  return Object.fromEntries(
    entries.map(([key, fallback]) => [key, sanitizeTranslatedValue(parsed[key], fallback)])
  );
}

async function generateLanguagePack(
  language: string,
  baseTranslations: Record<string, string>
): Promise<Record<string, string>> {
  const entries = Object.entries(baseTranslations);
  const chunks: Array<Array<[string, string]>> = [];
  for (let index = 0; index < entries.length; index += TRANSLATION_CHUNK_SIZE) {
    chunks.push(entries.slice(index, index + TRANSLATION_CHUNK_SIZE));
  }

  const translatedChunks = await Promise.all(
    chunks.map((chunk) =>
      translateChunk(language, chunk).catch(() => Object.fromEntries(chunk))
    )
  );

  return Object.assign({}, ...translatedChunks);
}

async function readStoredPack(): Promise<StoredLanguagePack | null> {
  const raw = await storageGetItem(LANGUAGE_PACK_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<StoredLanguagePack>;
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
  const payload: StoredLanguagePack = {
    language,
    translation,
    createdAt: new Date().toISOString(),
  };
  await storageSetItem(LANGUAGE_PACK_STORAGE_KEY, JSON.stringify(payload));
}

export async function clearStoredLanguagePack(): Promise<void> {
  await storageRemoveItem(LANGUAGE_PACK_STORAGE_KEY);
}

export async function getOrCreateDynamicLanguagePack(
  language: string,
  baseTranslations: Record<string, string>
): Promise<Record<string, string> | null> {
  const normalizedLanguage = normalizeLanguageCode(language);
  if (normalizedLanguage === 'en' || normalizedLanguage === 'hr') {
    await clearStoredLanguagePack();
    return null;
  }

  const stored = await readStoredPack();
  if (stored?.language === normalizedLanguage) {
    return stored.translation;
  }

  await clearStoredLanguagePack();
  const translation = await generateLanguagePack(normalizedLanguage, baseTranslations);
  await writeStoredPack(normalizedLanguage, translation);
  return translation;
}
