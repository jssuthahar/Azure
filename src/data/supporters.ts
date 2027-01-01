/**
 * People who bought a coffee: shown on the home page (latest three) and on /supporters/ (everyone).
 *
 * Only real supporters, copied from the Buy Me a Coffee dashboard. Never add a sample or made-up row.
 * Leave out anyone who paid privately or asks not to be listed. Use the name they chose there, never an email.
 * amount is optional: leave it out if the person would rather not show it.
 *
 * Example row:
 *   { name: 'Name they used', message: 'What they wrote', amount: 500, currency: 'INR', date: '2027-01-02' },
 */
export interface Supporter {
  name: string;
  message?: string;
  amount?: number;
  /** ISO code of the money they paid in, e.g. INR, USD, MYR. */
  currency?: string;
  /** yyyy-mm-dd */
  date: string;
}

const LIST: Supporter[] = [];

for (const s of LIST) {
  if (!s.name.trim() || s.name.includes('@')) throw new Error(`supporters: bad name "${s.name}"`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date)) throw new Error(`supporters: ${s.name} needs a yyyy-mm-dd date`);
  if (s.amount !== undefined && (!(s.amount > 0) || !/^[A-Z]{3}$/.test(s.currency ?? ''))) throw new Error(`supporters: ${s.name} needs an amount above 0 and a currency code`);
}

/** Newest first. */
export const SUPPORTERS = [...LIST].sort((a, b) => b.date.localeCompare(a.date));

export const money = (n: number, currency: string) =>
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en', { style: 'currency', currency, maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);

/** One total for each currency, from the amounts shown. Never converted, so the sum is always exact. */
export const totals = () => {
  const by = new Map<string, number>();
  for (const s of SUPPORTERS) if (s.amount) by.set(s.currency!, (by.get(s.currency!) ?? 0) + s.amount);
  return [...by].map(([c, n]) => money(n, c));
};
