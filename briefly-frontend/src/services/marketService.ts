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

interface YahooQuoteResponse {
  quoteResponse?: {
    result?: Array<{
      symbol?: string;
      shortName?: string;
      regularMarketChangePercent?: number;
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

const FALLBACK_SNAPSHOT: MarketSnapshot = {
  total: '$42,850.40',
  change: '+0.00%',
  stocks: [
    { name: 'S&P 500', change: '+0.00%', positive: true },
    { name: 'NASDAQ', change: '+0.00%', positive: true },
    { name: 'BTC/USD', change: '+0.00%', positive: true },
  ],
};

async function fetchViaBackend(symbols: string[]): Promise<MarketSnapshot> {
  const params = symbols.length > 0 ? `?symbols=${symbols.join(',')}` : '';
  return fetchJson<MarketSnapshot>(`${API_BASE_URL}/finance/portfolio${params}`);
}

async function fetchViaYahoo(symbols: string[]): Promise<MarketSnapshot> {
  const data = await fetchJson<YahooQuoteResponse>(
    `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbols.join(',')}`
  );

  const rows = (data.quoteResponse?.result ?? []).map((item) => {
    const pct = item.regularMarketChangePercent ?? 0;
    return {
      name: item.shortName ?? item.symbol ?? 'Market',
      change: `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`,
      positive: pct >= 0,
    };
  });

  const totalChange = rows.reduce((acc, row) => {
    const parsed = Number(row.change.replace('%', ''));
    return Number.isNaN(parsed) ? acc : acc + parsed;
  }, 0);

  return {
    total: '$42,850.40',
    change: `${totalChange >= 0 ? '+' : ''}${(rows.length ? totalChange / rows.length : 0).toFixed(2)}%`,
    stocks: rows.slice(0, 6),
  };
}

export async function fetchMarketSnapshot(symbols: string[] = ['^GSPC', '^IXIC', 'BTC-USD']): Promise<MarketSnapshot> {
  const targetSymbols = normalizeSymbols(symbols);

  // Prefer backend (no CORS issues) when available
  if (API_BASE_URL) {
    try {
      return await fetchViaBackend(targetSymbols);
    } catch {
      // Backend unavailable — try Yahoo directly as fallback
    }
  }

  // Direct Yahoo Finance (works on native, may fail on web due to CORS)
  try {
    return await fetchViaYahoo(targetSymbols);
  } catch {
    return FALLBACK_SNAPSHOT;
  }
}
