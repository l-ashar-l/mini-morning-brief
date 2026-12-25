'use server';

import { refresh } from 'next/cache';
import { addToWatchlist, ApiError, removeFromWatchlist } from '@/lib/api';

/** Returns a message to show when the change failed, or null when it worked. */
export async function changeWatchlist(_previous: string | null, form: FormData): Promise<string | null> {
  const symbol = String(form.get('symbol') ?? '');
  const change = form.get('intent') === 'remove' ? removeFromWatchlist : addToWatchlist;
  try {
    await change(symbol);
  } catch (error) {
    return error instanceof ApiError ? error.message : 'Could not save the change. Please try again.';
  } finally {
    // Also after a failure: "already on the watchlist" means this page was out of date.
    refresh();
  }
  return null;
}
