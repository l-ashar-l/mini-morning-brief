import type { Facts, StockBrief } from '@/lib/api';
import { formatChange, formatPrice } from '@/lib/format';

export function BriefCard({ stock }: { stock: StockBrief }) {
  return (
    <article className="card">
      <header className="card-header">
        <div>
          <h2>{stock.symbol}</h2>
          <p className="muted">
            {stock.name} · {stock.sector}
          </p>
        </div>
        {stock.facts && (
          <p className="change">
            <strong>{formatChange(stock.facts.dayChangePercent)}</strong>
            <span className="muted">Day change</span>
          </p>
        )}
      </header>

      {stock.flags.length > 0 && (
        <ul className="flags" aria-label="Flags">
          {stock.flags.map((flag) => (
            <li key={flag.name} className={`flag flag-${flag.level}`}>
              <span className="flag-level">{flag.level}</span> {flag.name}
            </li>
          ))}
        </ul>
      )}

      {stock.facts && <FactList facts={stock.facts} />}
      <p className={stock.facts ? undefined : 'muted'}>{stock.sentence}</p>
    </article>
  );
}

function FactList({ facts }: { facts: Facts }) {
  const items = [
    ['Close', formatPrice(facts.close)],
    ['Volume ratio', `${facts.volumeRatio.toFixed(2)}×`],
    ['20-day high', formatPrice(facts.high20)],
    ['20-day low', formatPrice(facts.low20)],
  ];
  return (
    <dl className="facts">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
