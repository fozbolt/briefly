import { popularAssets } from '../data/onboardingData';
import { fetchJson } from './http';

interface YahooSearchResult {
  quotes?: Array<{
    symbol?: string;
    shortname?: string;
    longname?: string;
    quoteType?: string;
    exchange?: string;
  }>;
}

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: {
        symbol?: string;
        shortName?: string;
        regularMarketPrice?: number;
        chartPreviousClose?: number;
      };
    }>;
  };
}

export interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  type: string;
  icon: string;
  color: string;
}

export interface MarketSnapshot {
  total: string;
  change: string;
  stocks: Array<{ name: string; change: string; positive: boolean }>;
}

interface MarketSnapshotCacheEntry {
  expiresAt: number;
  snapshot: MarketSnapshot;
}

function toPercentLabel(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

function parsePercentValue(value: string): number | null {
  const parsed = Number(value.replace(/[^0-9+-.]/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
}

function mapQuoteType(quoteType?: string): string {
  switch (quoteType) {
    case 'EQUITY':
      return 'Equity';
    case 'ETF':
      return 'ETF';
    case 'CRYPTOCURRENCY':
      return 'Crypto';
    case 'INDEX':
      return 'Index';
    default:
      return quoteType ?? 'Asset';
  }
}

export async function searchMarketAssets(query: string): Promise<MarketAsset[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return popularAssets;
  }

  try {
    const data = await fetchJson<YahooSearchResult>(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(trimmed)}`
    );

    const mapped = (data.quotes ?? [])
      .filter((item) => Boolean(item.symbol) && Boolean(item.shortname || item.longname))
      .slice(0, 20)
      .map((item, index) => ({
        id: `${item.symbol ?? 'asset'}-${index}`,
        symbol: item.symbol ?? '',
        name: item.shortname ?? item.longname ?? item.symbol ?? 'Unknown',
        type: mapQuoteType(item.quoteType),
        icon: '📊',
        color: '#2563EB',
      }));

    if (mapped.length > 0) {
      return mapped;
    }
  } catch {
    // Fall through to local matching.
  }

  return popularAssets.filter((asset) => {
    const haystack = `${asset.name} ${asset.symbol} ${asset.type}`.toLowerCase();
    return haystack.includes(trimmed.toLowerCase());
  });
}

function normalizeSymbols(symbols: string[]): string[] {
  const defaults = ['^GSPC', '^IXIC', 'BTC-USD'];
  const cleaned = symbols
    .map((item) => item.trim().toUpperCase())
    .filter((item) => item.length > 0)
    .filter((item, index, list) => list.indexOf(item) === index);

  if (cleaned.length === 0) {
    return defaults;
  }

  return cleaned.slice(0, 6);
}

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const SNAPSHOT_CACHE_TTL_MS = 60_000;
const marketSnapshotCache = new Map<string, MarketSnapshotCacheEntry>();

const FALLBACK_SNAPSHOT: MarketSnapshot = {
  total: 'Your assets averaged +0.00% today',
  change: '+0.00%',
  stocks: [
    { name: 'S&P 500', change: '+0.00%', positive: true },
    { name: 'NASDAQ', change: '+0.00%', positive: true },
    { name: 'BTC/USD', change: '+0.00%', positive: true },
  ],
};

async function fetchViaBackend(symbols: string[]): Promise<MarketSnapshot> {
  const params = symbols.length > 0 ? `?symbols=${symbols.join(',')}` : '';
  const snapshot = await fetchJson<MarketSnapshot>(`${API_BASE_URL}/finance/portfolio${params}`);
  return normalizeSnapshot(snapshot);
}

async function fetchViaYahoo(symbols: string[]): Promise<MarketSnapshot> {
  // v8 chart API: one request per symbol, fetched in parallel
  const responses = await Promise.allSettled(
    symbols.map((symbol) =>
      fetchJson<YahooChartResponse>(
        `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`
      )
    )
  );

  const rows = responses
    .filter((r): r is PromiseFulfilledResult<YahooChartResponse> => r.status === 'fulfilled')
    .map((r) => r.value.chart?.result?.[0]?.meta)
    .filter(Boolean)
    .map((meta) => {
      const price = meta!.regularMarketPrice ?? 0;
      const prevClose = meta!.chartPreviousClose ?? price;
      const pct = prevClose !== 0 ? ((price - prevClose) / prevClose) * 100 : 0;
      return {
        name: meta!.shortName ?? meta!.symbol ?? 'Market',
        change: `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`,
        positive: pct >= 0,
      };
    });

  if (rows.length === 0) throw new Error('No Yahoo Finance data');

  const totalChange = rows.reduce((acc, row) => {
    const parsed = Number(row.change.replace('%', ''));
    return Number.isNaN(parsed) ? acc : acc + parsed;
  }, 0);

  const avgChange = rows.length ? totalChange / rows.length : 0;

  return {
    total: `Your assets averaged ${toPercentLabel(avgChange)} today`,
    change: toPercentLabel(avgChange),
    stocks: rows.slice(0, 6),
  };
}

function normalizeSnapshot(snapshot: MarketSnapshot): MarketSnapshot {
  const rowChanges = snapshot.stocks
    .map((stock) => parsePercentValue(stock.change))
    .filter((value): value is number => value !== null);

  const derivedAverage =
    rowChanges.length > 0
      ? rowChanges.reduce((sum, value) => sum + value, 0) / rowChanges.length
      : null;
  const snapshotChange = parsePercentValue(snapshot.change);
  const finalChange = snapshotChange ?? derivedAverage ?? 0;

  return {
    total: `Your assets averaged ${toPercentLabel(finalChange)} today`,
    change: toPercentLabel(finalChange),
    stocks: snapshot.stocks,
  };
}

export async function fetchMarketSnapshot(
  symbols: string[] = ['^GSPC', '^IXIC', 'BTC-USD'],
  forceRefresh = false
): Promise<MarketSnapshot> {
  const targetSymbols = normalizeSymbols(symbols);
  const cacheKey = targetSymbols.join(',');
  const cached = marketSnapshotCache.get(cacheKey);

  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.snapshot;
  }

  // Prefer backend (no CORS issues) when available
  if (API_BASE_URL) {
    try {
      const snapshot = await fetchViaBackend(targetSymbols);
      marketSnapshotCache.set(cacheKey, {
        snapshot,
        expiresAt: Date.now() + SNAPSHOT_CACHE_TTL_MS,
      });
      return snapshot;
    } catch {
      // Backend unavailable — try Yahoo directly as fallback
    }
  }

  // Direct Yahoo Finance (works on native, may fail on web due to CORS)
  try {
    const snapshot = await fetchViaYahoo(targetSymbols);
    marketSnapshotCache.set(cacheKey, {
      snapshot,
      expiresAt: Date.now() + SNAPSHOT_CACHE_TTL_MS,
    });
    return snapshot;
  } catch {
    return FALLBACK_SNAPSHOT;
  }
}
