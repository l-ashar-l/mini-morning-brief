import { WINDOW_DAYS } from './facts';
import type { Facts } from './types';

const rupees = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function buildSentence(symbol: string, facts: Facts): string {
  const close = rupees.format(facts.closePaise / 100);
  const change = describeChange(facts.dayChangePercent);
  const volume = facts.volumeRatio.toFixed(1);
  return `${symbol} closed at ₹${close}, ${change}, on ${volume} times its ${WINDOW_DAYS}-day average volume.`;
}

function describeChange(percent: number): string {
  if (percent === 0) return 'unchanged';
  const direction = percent > 0 ? 'up' : 'down';
  const size = Math.abs(percent).toFixed(2);
  return size === '0.00' ? `${direction} less than 0.01%` : `${direction} ${size}%`;
}
