import { describe, expect, it, vi } from 'vitest';
import {
  fetchDailyWisdom,
  fetchDailyWisdomList,
  fetchRandomFact,
  fetchRandomFactList,
} from './wisdomFactService';

describe('wisdomFactService', () => {
  it('returns deterministic wisdom quote when random is stubbed', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const wisdom = await fetchDailyWisdom();
    expect(wisdom.author).toBe('Marcus Aurelius');
    expect(wisdom.category).toBe('Stoicism');
  });

  it('returns deterministic random fact when random is stubbed', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const fact = await fetchRandomFact();
    expect(fact.title).toBeTruthy();
    expect(fact.body.length).toBeGreaterThan(20);
  });

  it('returns the requested number of quotes filtered by selected topics', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const quotes = await fetchDailyWisdomList(2, ['Stoicism']);

    expect(quotes).toHaveLength(2);
    expect(quotes.every((quote) => quote.topics?.includes('Stoicism'))).toBe(true);
  });

  it('returns the requested number of facts filtered by selected categories', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const facts = await fetchRandomFactList(2, ['Science']);

    expect(facts).toHaveLength(2);
    expect(facts.every((fact) => fact.categories?.includes('Science'))).toBe(true);
  });
});
