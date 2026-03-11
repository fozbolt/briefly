import { describe, expect, it, vi } from 'vitest';
import { fetchDailyWisdom, fetchRandomFact } from './wisdomFactService';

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
});
