import { describe, expect, it } from 'vitest';
import { normalizeTextForSpeech } from './speechText';

describe('speechText.normalizeTextForSpeech', () => {
  it('expands common acronyms into spoken phrases', () => {
    expect(
      normalizeTextForSpeech('AI and LLM APIs improve UX for ETF investors.')
    ).toBe(
      'artificial intelligence and large language model application programming interfaces improve user experience for exchange traded fund investors.'
    );
  });

  it('removes ticker-style parentheses and web symbols that sound unnatural', () => {
    expect(
      normalizeTextForSpeech('Nvidia (NVDA) beat the S&P 500 • details at https://example.com')
    ).toBe('Nvidia beat the S and P 500, details at');
  });
});
