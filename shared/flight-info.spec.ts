import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { describeDate, describeTime } from './calendar-date';
import { LIMITS, flightInfoSchema } from './flight-info';
import { parseFlightNumber } from './flight-number';

const valid = {
  airline: 'British Airways',
  arrivalDate: '2027-01-15',
  arrivalTime: '14:35',
  flightNumber: 'BA2490',
  numOfGuests: 4,
};

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-28T15:00:00Z') }));
afterEach(() => vi.useRealTimers());

describe('flight numbers', () => {
  it.each([
    ['BA2490', 'BA', '2490'],
    ['ba 2490', 'BA', '2490'],
    ['BA-2490', 'BA', '2490'],
    ['b6 123', 'B6', '123'],
    ['9W–542', '9W', '542'],
    ['U2 8001', 'U2', '8001'],
    ['BAW117', 'BAW', '117'],
    ['AF296Q', 'AF', '296Q'],
    ['\u200bBA\u00a02490', 'BA', '2490'],
  ])('reads %s', (input, airlineCode, number) => {
    expect(parseFlightNumber(input)).toEqual({ airlineCode, number });
  });

  it.each(['', '2490', '12345', 'BA', 'BA0', 'BA 12345', 'British Airways 249', 'BA249/BA250'])(
    'refuses "%s"',
    (input) => expect(parseFlightNumber(input)).toBeNull(),
  );

  it('explains when only the letters are missing', () => {
    expect(messages({ flightNumber: '2490' })).toEqual([
      'Include the letters at the start of your flight number, for example BA\u00a02490',
    ]);
  });
});

describe('what is sent', () => {
  it('tidies the flight number and leaves out blank comments', () => {
    const details = { ...valid, flightNumber: 'ba 2490', airline: ' KLM ', comments: '  ' };
    expect(flightInfoSchema.parse(details)).toEqual({ ...valid, airline: 'KLM' });
  });

  it('passes comments along when there are any', () => {
    expect(flightInfoSchema.parse({ ...valid, comments: ' Car seat ' }).comments).toBe('Car seat');
  });
});

describe('arrival dates', () => {
  it.each(['', 'not a date', '2027-02-31', '01/15/2027'])('refuses "%s"', (arrivalDate) => {
    expect(messages({ arrivalDate })).toEqual(['Enter the date your flight lands']);
  });

  it('accepts today, and refuses yesterday and more than a year ahead', () => {
    expect(messages({ arrivalDate: '2026-12-28' })).toEqual([]);
    expect(messages({ arrivalDate: '2026-12-27' })).toEqual([
      'Arrival date must be today or later',
    ]);
    expect(messages({ arrivalDate: '2027-12-28' })).toEqual([]);
    expect(messages({ arrivalDate: '2027-12-29' })).toEqual([
      'Arrival date must be within the next year',
    ]);
  });

  it('accepts the day before in UTC while it is still today in Hawaii', () => {
    vi.setSystemTime('2026-12-29T05:00:00Z');
    expect(messages({ arrivalDate: '2026-12-28', arrivalTime: '19:30' })).toEqual([]);
  });

  it('refuses a time on the same day once it has passed in every time zone', () => {
    // It is 3 AM at UTC-12.
    const passed = ['That time has passed. Check the date and time you land'];
    expect(messages({ arrivalDate: '2026-12-28', arrivalTime: '02:59' })).toEqual(passed);
    expect(messages({ arrivalDate: '2026-12-28', arrivalTime: '03:00' })).toEqual([]);
    expect(messages({ arrivalDate: '2026-12-29', arrivalTime: '00:00' })).toEqual([]);
  });

  it('reads a date back as the same day, wherever the guest is', () => {
    expect(describeDate('2027-01-15')).toBe('Friday, January 15, 2027');
    expect(describeTime('00:05')).toMatch(/^12:05\sAM$/);
  });
});

describe('guests, time and comments', () => {
  it.each([null, 0, -1, 2.5, LIMITS.maxGuests + 1, '4'])('refuses %s guests', (numOfGuests) => {
    expect(messages({ numOfGuests })).toHaveLength(1);
  });

  it.each(['', '24:00', '9:30', '14:60'])('refuses "%s" as a time', (arrivalTime) => {
    expect(messages({ arrivalTime })).toEqual(['Enter the time your flight lands']);
  });

  it('refuses unknown fields and comments that are too long', () => {
    expect(messages({ extra: true })).toHaveLength(1);
    expect(messages({ comments: 'x'.repeat(LIMITS.commentsLength + 1) })).toHaveLength(1);
  });
});

function messages(changes: object): string[] {
  const result = flightInfoSchema.safeParse({ ...valid, ...changes });
  return result.success ? [] : result.error.issues.map(({ message }) => message);
}
