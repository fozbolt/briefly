const SPEECH_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bS&P 500\b/gi, 'S and P 500'],
  [/\bAI\b/gi, 'artificial intelligence'],
  [/\bLLM\b/gi, 'large language model'],
  [/\bAPI\b/gi, 'application programming interface'],
  [/\bAPIs\b/gi, 'application programming interfaces'],
  [/\bUI\b/gi, 'user interface'],
  [/\bUX\b/gi, 'user experience'],
  [/\bCEO\b/gi, 'chief executive officer'],
  [/\bCTO\b/gi, 'chief technology officer'],
  [/\bCFO\b/gi, 'chief financial officer'],
  [/\bETF\b/gi, 'exchange traded fund'],
  [/\bETFs\b/gi, 'exchange traded funds'],
];

export function normalizeTextForSpeech(text: string): string {
  let normalized = text;

  normalized = normalized.replace(/https?:\/\/\S+/gi, ' ');
  normalized = normalized.replace(/\bwww\.\S+/gi, ' ');
  normalized = normalized.replace(/\(([A-Z]{2,6})\)/g, ' ');
  normalized = normalized.replace(/•/g, ', ');
  normalized = normalized.replace(/->/g, ' to ');
  normalized = normalized.replace(/&/g, ' and ');
  normalized = normalized.replace(/[–—]/g, ', ');

  for (const [pattern, replacement] of SPEECH_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }

  return normalized
    .replace(/\s+,/g, ',')
    .replace(/\s+\./g, '.')
    .replace(/\s+/g, ' ')
    .trim();
}
