import type { Metadata } from 'next';
import { WatchlistRow } from '@/components/watchlist-row';
import { getInstruments, getWatchlist } from '@/lib/api';

export const metadata: Metadata = { title: 'Watchlist · Mini Morning Brief' };

export const dynamic = 'force-dynamic';

export default async function WatchlistPage() {
  const [instruments, watchlist] = await Promise.all([getInstruments(), getWatchlist()]);
  const watched = new Set(watchlist.map((stock) => stock.symbol));

  return (
    <>
      <h1>Watchlist</h1>
      <p className="muted">
        Following {watched.size} of {instruments.length} stocks
      </p>
      <ul className="watchlist">
        {instruments.map((stock) => (
          <WatchlistRow key={stock.symbol} stock={stock} watched={watched.has(stock.symbol)} />
        ))}
      </ul>
    </>
  );
}
