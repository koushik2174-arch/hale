/** Indian digit grouping: 1,400 and 1,00,000. */
export const formatNumber = (value: number): string => value.toLocaleString('en-IN');

/** "16 Mar" from "2027-03-16"; adds the year only when it is not the current one. */
export function formatShortDate(localDate: string, now: Date = new Date()): string {
  const [year, month, day] = localDate.split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  const sameYear = date.getUTCFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  }).format(date);
}

/** The device's IANA timezone, e.g. "Asia/Kolkata". */
export const deviceTimezone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The device's calendar day as YYYY-MM-DD: the day a meal eaten now belongs to. */
export function localToday(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
