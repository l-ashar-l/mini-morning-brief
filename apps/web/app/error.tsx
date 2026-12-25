'use client';

export default function ErrorPage() {
  return (
    <div className="notice" role="alert">
      <p>The market data service can’t be reached right now.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Try again
      </button>
    </div>
  );
}
