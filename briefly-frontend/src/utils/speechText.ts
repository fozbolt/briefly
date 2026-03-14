const COMMON_SPEECH_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bS&P 500\b/gi, 'S and P 500'],
  [/\bETF\b/gi, 'exchange traded fund'],
  [/\bETFs\b/gi, 'exchange traded funds'],
];

const ENGLISH_SPEECH_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bAI\b/gi, 'artificial intelligence'],
  [/\bLLM\b/gi, 'large language model'],
  [/\bAPI\b/gi, 'application programming interface'],
  [/\bAPIs\b/gi, 'application programming interfaces'],
  [/\bUI\b/gi, 'user interface'],
  [/\bUX\b/gi, 'user experience'],
  [/\bCEO\b/gi, 'chief executive officer'],
  [/\bCTO\b/gi, 'chief technology officer'],
  [/\bCFO\b/gi, 'chief financial officer'],
];

const CROATIAN_SPEECH_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bAI\b/gi, 'umjetna inteligencija'],
  [/\bLLM\b/gi, 'veliki jezični model'],
  [/\bAPI\b/gi, 'api'],
  [/\bAPIs\b/gi, 'api sučelja'],
  [/\bUI\b/gi, 'korisničko sučelje'],
  [/\bUX\b/gi, 'korisničko iskustvo'],
  [/\bCEO\b/gi, 'glavni izvršni direktor'],
  [/\bCTO\b/gi, 'tehnološki direktor'],
  [/\bCFO\b/gi, 'financijski direktor'],
  [/%/g, ' posto'],
];

function normalizeLocale(locale?: string): string {
  return locale?.trim().toLowerCase().split('-')[0] ?? 'en';
}

export function normalizeTextForSpeech(text: string, locale = 'en'): string {
  const language = normalizeLocale(locale);
  const languageReplacements =
    language === 'hr' ? CROATIAN_SPEECH_REPLACEMENTS : ENGLISH_SPEECH_REPLACEMENTS;

  let normalized = text;

  normalized = normalized.replace(/https?:\/\/\S+/gi, ' ');
  normalized = normalized.replace(/\bwww\.\S+/gi, ' ');
  normalized = normalized.replace(/\(([A-Z]{2,6})\)/g, ' ');
  normalized = normalized.replace(/[•·]/g, ', ');
  normalized = normalized.replace(/->/g, language === 'hr' ? ' do ' : ' to ');
  normalized = normalized.replace(/&/g, language === 'hr' ? ' i ' : ' and ');
  normalized = normalized.replace(/[–—]/g, ', ');
  normalized = normalized.replace(/[|/]+/g, ', ');
  normalized = normalized.replace(/\s*:\s*/g, '. ');
  normalized = normalized.replace(/\s*;\s*/g, '. ');

  for (const [pattern, replacement] of COMMON_SPEECH_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }

  for (const [pattern, replacement] of languageReplacements) {
    normalized = normalized.replace(pattern, replacement);
  }

  return normalized
    .replace(/\s+,/g, ',')
    .replace(/\s+\./g, '.')
    .replace(/\s+/g, ' ')
    .trim();
}
