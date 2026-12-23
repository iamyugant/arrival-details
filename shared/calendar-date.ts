/**
 * Calendar dates are kept as plain `YYYY-MM-DD` text from the date picker to the endpoint.
 * `new Date('2027-01-15')` is midnight UTC, which is still January 14 across the Americas,
 * so a date is only turned into a `Date` here, and always read back in UTC.
 */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export function isCalendarDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects dates that do not exist, such as February 31.
  return !Number.isNaN(date.getTime()) && toIsoDate(date) === value;
}

/**
 * The earliest local time a flight can still land, by the last clock in the world (UTC-12). The
 * resort's time zone is unknown, so an arrival is only in the past once it has passed there too.
 */
export function earliestArrival(now = new Date()): { date: string; time: string } {
  const [date, time] = new Date(now.getTime() - 12 * HOUR).toISOString().split('T');
  return { date, time: time.slice(0, 5) };
}

export function latestArrivalDate(maxDaysAhead: number, now = new Date()): string {
  return toIsoDate(new Date(now.getTime() + maxDaysAhead * DAY));
}

/** "Friday, January 15, 2027" */
export function describeDate(value: string): string {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** "2:35 PM" */
export function describeTime(value: string): string {
  return new Date(`2000-01-01T${value}:00Z`).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
