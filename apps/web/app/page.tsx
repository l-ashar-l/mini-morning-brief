import Link from 'next/link';
import { BriefCard } from '@/components/brief-card';
import { ApiError, getBrief, type Brief } from '@/lib/api';
import { formatDate } from '@/lib/format';

interface Props {
  searchParams: Promise<{ date?: string | string[] }>;
}

export default async function BriefPage({ searchParams }: Props) {
  const { date } = await searchParams;
  const requestedDate = Array.isArray(date) ? date[0] : date;
  const result = await loadBrief(requestedDate);

  if ('error' in result) {
    return (
      <>
        <h1>Morning brief</h1>
        <DatePicker value={requestedDate} />
        <div className="notice" role="alert">
          <p>{result.error}</p>
          {requestedDate !== undefined && <Link href="/">Show the latest brief</Link>}
        </div>
      </>
    );
  }

  const { brief } = result;
  return (
    <>
      <h1>Morning brief</h1>
      <p className="data-date">Data as of {formatDate(brief.date)}</p>
      <DatePicker value={brief.date} />
      {brief.stocks.length === 0 ? (
        <div className="notice">
          <p>Your watchlist is empty.</p>
          <Link href="/watchlist">Add stocks to see their brief</Link>
        </div>
      ) : (
        <div className="cards">
          {brief.stocks.map((stock) => (
            <BriefCard key={stock.symbol} stock={stock} />
          ))}
        </div>
      )}
    </>
  );
}

async function loadBrief(date?: string): Promise<{ brief: Brief } | { error: string }> {
  try {
    return { brief: await getBrief(date) };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}

function DatePicker({ value }: { value?: string }) {
  return (
    <form className="date-picker" action="/" key={value}>
      <label htmlFor="date">View another date</label>
      <input id="date" name="date" type="date" defaultValue={value} required />
      <button type="submit">View</button>
    </form>
  );
}
