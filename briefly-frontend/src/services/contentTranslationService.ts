import { storageGetItem, storageRemoveItem, storageSetItem } from './storage';

const CONTENT_TRANSLATION_STORAGE_KEY = 'briefly.i18n.content-pack.v1';
const FREE_LLM_BASE = process.env.EXPO_PUBLIC_FREE_LLM_BASE ?? 'https://text.pollinations.ai';
const FREE_LLM_MODEL = process.env.EXPO_PUBLIC_FREE_LLM_MODEL ?? 'openai-fast';
const CONTENT_TRANSLATION_CHUNK_SIZE = 6;
const CONTENT_TRANSLATION_RETRY_COUNT = 1;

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
  // Must contain at least one letter to be worth translating
  return /[A-Za-z\u00C0-\u024F]/.test(trimmed);
}

/**
 * Quick heuristic: if a string already appears to be in the target language,
 * skip sending it for translation. We check against a small set of very common
 * words per language. This avoids re-translating content that was already
 * localised (e.g. morning-briefing copy assembled from i18n strings).
 */
const LANGUAGE_MARKERS: Record<string, RegExp> = {
  hr: /\b(dan|danas|vaš[ae]?|nije|ima|ali|koji|kroz|sve|dobr[oaei]|jutro|večer|nije|nema|pregled|zadac[ie]|poruk[ae]|prognoz[ae]|vijest[i]|slobodan|nadolaze[ćc][ie]|sažec[ie]|planirajte|procijenjeno|događaj[ai]?|kalendar)\b/i,
  sl: /\b(dan|danes|vaš[ae]?|ni|ima|ampak|kateri|skozi|vse|dobr[oaei]|jutro|večer|pregled|nalog[ei]|sporočil[ao]|napoved[i]?|novic[ei]|prost|prihajajoč[ie]|povzetk[ei]|načrtujte)\b/i,
  de: /\b(und|der|die|das|ist|ein[e]?|nicht|mit|für|auf|werden|haben|wird|nach|über|auch|als|noch|bei)\b/i,
  fr: /\b(les?|des?|une?|est|pas|pour|dans|avec|sur|sont|vous|nous|que|qui|cette|mais|ses|aux|par)\b/i,
  es: /\b(los?|las?|una?|del|por|para|con|está|son|como|más|pero|sus|este|esta|tiene|todo)\b/i,
  it: /\b(gli|una?|del|per|con|sono|come|più|suo|suo|questa?|tutto|anche|loro|delle?|alla?)\b/i,
  pt: /\b(uma?|dos?|das?|por|para|com|são|como|mais|mas|seus?|suas?|esta|todo|também)\b/i,
};

function appearsAlreadyTranslated(value: string, targetLanguage: string): boolean {
  const marker = LANGUAGE_MARKERS[targetLanguage];
  if (!marker) {
    return false;
  }
  // Count how many words match the target language's common words
  const words = value.split(/\s+/).filter((w) => w.length > 2);
  if (words.length < 3) {
    return false; // Too short to judge
  }
  const matchCount = words.filter((w) => marker.test(w)).length;
  // If >30% of words match target language markers, likely already translated
  return matchCount / words.length > 0.3;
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

// --- Google Translate (free endpoint, primary) ---

async function googleTranslateSingle(
  text: string,
  targetLanguage: string
): Promise<string> {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(targetLanguage)}` +
    `&dt=t&q=${encodeURIComponent(text)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Google Translate failed (${response.status})`);
  }
  const json = (await response.json()) as unknown;
  if (!Array.isArray(json) || !Array.isArray(json[0])) {
    throw new Error('Unexpected Google Translate response format');
  }
  // Response format: [[["translated text","source text",...],...],...]
  const segments = json[0] as Array<unknown[]>;
  return segments
    .map((segment) => (typeof segment[0] === 'string' ? segment[0] : ''))
    .join('');
}

async function translateChunkViaGoogle(
  language: string,
  entries: Array<[string, string]>
): Promise<Record<string, string>> {
  const results = await Promise.allSettled(
    entries.map(async ([key, value]) => {
      const translated = await googleTranslateSingle(value, language);
      return [key, translated] as [string, string];
    })
  );

  const translated: Record<string, string> = {};
  const failed: Array<[string, string]> = [];

  entries.forEach(([key, fallback], index) => {
    const result = results[index];
    if (result.status === 'fulfilled') {
      translated[key] = sanitizeTranslatedValue(result.value[1], fallback);
    } else {
      failed.push([key, fallback]);
    }
  });

  return { translated, failed } as unknown as Record<string, string>;
}

// --- LLM translation (fallback) ---

async function translateChunkViaLLM(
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

  const postResponse = await fetch(`${FREE_LLM_BASE}/openai/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: prompt }],
      model: FREE_LLM_MODEL,
    }),
  });
  if (!postResponse.ok) {
    throw new Error(`LLM translation failed (${postResponse.status})`);
  }
  const json = (await postResponse.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content ?? '';
  if (!text) {
    throw new Error('Empty LLM response');
  }

  const parsed = parseJsonObject(text);
  if (!parsed) {
    throw new Error('LLM response was not valid JSON');
  }

  return Object.fromEntries(
    entries.map(([key, fallback], index) => [
      key,
      sanitizeTranslatedValue(parsed[`k${index}`], fallback),
    ])
  );
}

// --- Combined: Google first, LLM fallback for failures ---

async function translateChunk(
  language: string,
  entries: Array<[string, string]>
): Promise<Record<string, string>> {
  // Try Google Translate for each entry individually
  const googleResults = await Promise.allSettled(
    entries.map(async ([key, value]) => {
      const translated = await googleTranslateSingle(value, language);
      return [key, translated] as [string, string];
    })
  );

  const translated: Record<string, string> = {};
  const failed: Array<[string, string]> = [];

  entries.forEach(([key, fallback], index) => {
    const result = googleResults[index];
    if (result.status === 'fulfilled') {
      translated[key] = sanitizeTranslatedValue(result.value[1], fallback);
    } else {
      failed.push([key, fallback]);
    }
  });

  // Fallback to LLM for any Google Translate failures
  if (failed.length > 0) {
    if (__DEV__) {
      console.debug(`[ContentTranslation] ${failed.length} item(s) failed Google Translate, falling back to LLM`);
    }
    try {
      const llmResult = await translateChunkViaLLM(language, failed);
      Object.assign(translated, llmResult);
    } catch (llmError) {
      if (__DEV__) {
        console.warn('[ContentTranslation] LLM fallback also failed', llmError);
      }
      // Use original English as last resort
      for (const [key, fallback] of failed) {
        translated[key] = fallback;
      }
    }
  }

  return translated;
}

async function translateChunkWithRetry(
  language: string,
  entries: Array<[string, string]>
): Promise<Record<string, string>> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt <= CONTENT_TRANSLATION_RETRY_COUNT; attempt += 1) {
    try {
      return await translateChunk(language, entries);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError ?? new Error('Translation failed');
}

function shouldPersistTranslatedValue(
  language: string,
  source: string,
  translated: string
): boolean {
  const normalizedSource = source.trim();
  const normalizedTranslated = translated.trim();
  if (!normalizedSource || !normalizedTranslated) {
    return false;
  }
  if (normalizedTranslated === normalizedSource) {
    const normalizedLanguage = normalizeLanguageCode(language);
    if (normalizedLanguage !== 'en' && shouldTranslate(normalizedSource)) {
      return false;
    }
  }
  return true;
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
    (value) =>
      shouldTranslate(value) &&
      !baseTranslations[value] &&
      !appearsAlreadyTranslated(value, normalizedLanguage)
  );

  // Cache already-translated items so they don't get re-sent on next refresh
  for (const value of uniqueValues) {
    if (
      !baseTranslations[value] &&
      appearsAlreadyTranslated(value, normalizedLanguage)
    ) {
      baseTranslations[value] = value;
    }
  }

  if (unresolved.length > 0) {
    const chunks: Array<Array<[string, string]>> = [];
    for (let index = 0; index < unresolved.length; index += CONTENT_TRANSLATION_CHUNK_SIZE) {
      const slice = unresolved.slice(index, index + CONTENT_TRANSLATION_CHUNK_SIZE);
      chunks.push(slice.map((value) => [value, value] as [string, string]));
    }

    let failedCount = 0;

    for (const chunk of chunks) {
      try {
        const translated = await translateChunkWithRetry(normalizedLanguage, chunk);
        for (const [source, value] of Object.entries(translated)) {
          if (shouldPersistTranslatedValue(normalizedLanguage, source, value)) {
            baseTranslations[source] = value;
          }
        }
      } catch {
        for (const item of chunk) {
          try {
            const translated = await translateChunkWithRetry(normalizedLanguage, [item]);
            for (const [source, value] of Object.entries(translated)) {
              if (shouldPersistTranslatedValue(normalizedLanguage, source, value)) {
                baseTranslations[source] = value;
              }
            }
          } catch {
            failedCount += 1;
            // Do not cache untranslated fallback strings; let future refreshes retry.
          }
        }
      }
    }

    if (failedCount > 0) {
      console.warn(`Content translation: ${failedCount} item(s) failed to translate to ${normalizedLanguage}`);
    }

    await writeStoredPack(normalizedLanguage, baseTranslations);
  }

  return Object.fromEntries(
    uniqueValues.map((value) => [value, baseTranslations[value] ?? value])
  );
}
