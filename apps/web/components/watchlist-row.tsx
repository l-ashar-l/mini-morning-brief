'use client';

import { useActionState } from 'react';
import { changeWatchlist } from '@/app/watchlist/actions';
import type { Stock } from '@/lib/api';

export function WatchlistRow({ stock, watched }: { stock: Stock; watched: boolean }) {
  const [error, submit, pending] = useActionState(changeWatchlist, null);
  const intent = watched ? 'remove' : 'add';

  return (
    <li>
      <div>
        <strong>{stock.symbol}</strong>
        <p className="muted">
          {stock.name} · {stock.sector}
        </p>
        {error && (
          <p className="row-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <form action={submit}>
        <input type="hidden" name="symbol" value={stock.symbol} />
        <input type="hidden" name="intent" value={intent} />
        <button
          type="submit"
          className={watched ? undefined : 'primary'}
          disabled={pending}
          aria-label={`${watched ? 'Remove' : 'Add'} ${stock.symbol}`}
        >
          {watched ? 'Remove' : 'Add'}
        </button>
      </form>
    </li>
  );
}
