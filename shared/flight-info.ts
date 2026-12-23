import * as z from 'zod/mini';
import { earliestArrival, isCalendarDate, latestArrivalDate } from './calendar-date';
import { isMissingAirlineCode, parseFlightNumber } from './flight-number';

/** Assumptions the brief leaves open. Change them here and both the form and the function follow. */
export const LIMITS = {
  airlineLength: 60,
  commentsLength: 500,
  maxGuests: 20,
  maxDaysAhead: 365,
} as const;

/** The body the resort's endpoint expects. */
export interface FlightInfoPayload {
  airline: string;
  arrivalDate: string;
  arrivalTime: string;
  flightNumber: string;
  numOfGuests: number;
  comments?: string;
}

export const ARRIVAL_TIME_PASSED = 'That time has passed. Check the date and time you land';
const GUESTS_RANGE = `Number of guests must be between 1 and ${LIMITS.maxGuests}`;

/** One rule per field, with the message the guest sees when it fails. */
export const flightInfoFields = {
  flightNumber: z.pipe(
    z.string(),
    z.transform((value, context) => {
      const flight = parseFlightNumber(value);
      if (flight) return flight.airlineCode + flight.number;

      context.issues.push({ code: 'custom', message: flightNumberMessage(value), input: value });
      return z.NEVER;
    }),
  ),
  airline: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, 'Enter the airline you are flying with'),
      z.maxLength(
        LIMITS.airlineLength,
        `Airline must be ${LIMITS.airlineLength} characters or fewer`,
      ),
    ),
  arrivalDate: z.string().check(({ value, issues }) => {
    const message = arrivalDateProblem(value);
    if (message) issues.push({ code: 'custom', message, input: value });
  }),
  arrivalTime: z
    .string()
    .check(z.regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter the time your flight lands')),
  numOfGuests: z
    .number('Enter how many guests need a ride')
    .check(
      z.multipleOf(1, 'Number of guests must be a whole number'),
      z.minimum(1, GUESTS_RANGE),
      z.maximum(LIMITS.maxGuests, GUESTS_RANGE),
    ),
  comments: z.optional(
    z
      .string()
      .check(
        z.trim(),
        z.maxLength(
          LIMITS.commentsLength,
          `Comments must be ${LIMITS.commentsLength} characters or fewer`,
        ),
      ),
  ),
};

/** Only for the earliest day a flight can land. The date's own rule refuses the days before it. */
export function hasTimePassed(arrivalDate: string, arrivalTime: string): boolean {
  const earliest = earliestArrival();
  return arrivalDate === earliest.date && arrivalTime < earliest.time;
}

/**
 * Checks and tidies a submission. The form uses it to help the guest, and the Cloud Function uses
 * it again because anything sent from a browser can be forged.
 */
export const flightInfoSchema = z.pipe(
  z.strictObject(flightInfoFields).check(
    z.refine(({ arrivalDate, arrivalTime }) => !hasTimePassed(arrivalDate, arrivalTime), {
      message: ARRIVAL_TIME_PASSED,
      path: ['arrivalTime'],
    }),
  ),
  z.transform(({ comments, ...details }): FlightInfoPayload =>
    comments ? { ...details, comments } : details,
  ),
);

function flightNumberMessage(value: string): string {
  if (!value.trim()) return 'Enter your flight number, for example BA\u00a02490';
  if (isMissingAirlineCode(value)) {
    return 'Include the letters at the start of your flight number, for example BA\u00a02490';
  }
  return 'Enter one flight number like the one on your ticket, for example BA\u00a02490';
}

function arrivalDateProblem(value: string): string | null {
  if (!isCalendarDate(value)) return 'Enter the date your flight lands';
  if (value < earliestArrival().date) return 'Arrival date must be today or later';
  if (value > latestArrivalDate(LIMITS.maxDaysAhead)) {
    return 'Arrival date must be within the next year';
  }
  return null;
}
