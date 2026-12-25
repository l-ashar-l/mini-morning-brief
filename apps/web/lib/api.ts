import 'server-only';

export interface Stock {
  symbol: string;
  name: string;
  sector: string;
}

export type FlagLevel = 'critical' | 'caution' | 'info';

export interface Flag {
  name: string;
  level: FlagLevel;
}

export interface Facts {
  close: number;
  dayChangePercent: number;
  volumeRatio: number;
  high20: number;
  low20: number;
}

export interface StockBrief extends Stock {
  status: 'ok' | 'not_enough_history' | 'no_trading_data';
  facts: Facts | null;
  flags: Flag[];
  sentence: string;
}

export interface Brief {
  date: string;
  stocks: StockBrief[];
}

/** Longer than the API's own database timeouts, so its error arrives first. */
const TIMEOUT_MS = 12_000;

/** The API understood the request and refused it; the message is safe to show. */
export class ApiError extends Error {}

export const getInstruments = () => request<Stock[]>('/instruments');
export const getWatchlist = () => request<Stock[]>('/watchlist');

export const getBrief = (date?: string) =>
  request<Brief>(date === undefined ? '/brief' : `/brief?${new URLSearchParams({ date })}`);

export const addToWatchlist = (symbol: string) =>
  request<{ symbol: string }>('/watchlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbol }),
  });

export const removeFromWatchlist = (symbol: string) =>
  request<void>(`/watchlist/${encodeURIComponent(symbol)}`, { method: 'DELETE' });

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = process.env.API_URL;
  if (!baseUrl) throw new Error('API_URL is not set');

  const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
    ...init,
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 204) return undefined as T;
  if (response.ok) return (await response.json()) as T;
  if (response.status >= 500) throw new Error(`API returned ${response.status} for ${path}`);

  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  throw new ApiError(body?.message ?? 'The request was rejected');
}
