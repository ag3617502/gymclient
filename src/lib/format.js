let currency = 'INR';
export const setCurrency = (c) => {
  currency = c || 'INR';
};

export const money = (n, { compact = false } = {}) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: compact ? 1 : 0,
    notation: compact ? 'compact' : 'standard',
  }).format(n || 0);

export const num = (n) => new Intl.NumberFormat('en-IN').format(n || 0);

/** Calendar dates are stored as UTC midnight, so format them in UTC. */
export const date = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—';

/** Real timestamps (payments, check-ins) format in the viewer's local time. */
export const dateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export const time = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—');

export const monthLabel = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
};

export const todayISO = () => new Date().toLocaleDateString('en-CA');
export const thisMonthISO = () => todayISO().slice(0, 7);

export const titleCase = (s = '') => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

export function daysLeftText(d) {
  if (d === null || d === undefined) return 'No plan';
  if (d < 0) return `Expired ${Math.abs(d)}d ago`;
  if (d === 0) return 'Ends today';
  if (d === 1) return '1 day left';
  return `${d} days left`;
}

export const PAYMENT_MODES = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'other', label: 'Other' },
];

export const GOALS = ['weight_loss', 'muscle_gain', 'fitness', 'strength', 'endurance', 'other'];
