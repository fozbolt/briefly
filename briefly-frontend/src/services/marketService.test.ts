import { beforeEach, describe, expect, it, vi } from 'vitest';

const serviceMocks = vi.hoisted(() => ({
  fetchJson: vi.fn(),
}));

vi.mock('./http', () => ({
  fetchJson: serviceMocks.fetchJson,
}));

describe('marketService', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it('normalizes backend portfolio totals into the percent-based summary used by the app', async () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://api.briefly.local';
    serviceMocks.fetchJson.mockResolvedValueOnce({
      total: '$12,400.00',
      change: '-1.25%',
      stocks: [
        { name: 'SPY', change: '-1.10%', positive: false },
        { name: 'QQQ', change: '-1.40%', positive: false },
      ],
    });

    const { fetchMarketSnapshot } = await import('./marketService');
    const snapshot = await fetchMarketSnapshot(['SPY', 'QQQ'], true);

    expect(snapshot.total).toBe('Your assets averaged -1.25% today');
    expect(snapshot.change).toBe('-1.25%');
    expect(snapshot.stocks).toHaveLength(2);
    expect(serviceMocks.fetchJson).toHaveBeenCalledWith(
      'https://api.briefly.local/finance/portfolio?symbols=SPY,QQQ'
    );
  });
});
