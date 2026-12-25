const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

export const formatPrice = (price: number) => rupees.format(price);

/** 2026-12-17 becomes 17 Dec 2026. Works on the text, so time zones cannot shift the day. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${day} ${MONTHS[(month ?? 1) - 1]} ${year}`;
}

export function formatChange(percent: number): string {
  const size = Math.abs(percent).toFixed(2);
  if (percent === 0 || size === '0.00') return '0.00%';
  return `${percent > 0 ? '+' : '−'}${size}%`;
}
