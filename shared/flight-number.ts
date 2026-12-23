export interface FlightNumber {
  airlineCode: string;
  /** Digits plus an optional letter, for example `2490` or `296Q`. */
  number: string;
}

/**
 * Two letters or digits with at least one letter (BA, B6, 9W), or a three-letter code (BAW),
 * then one to four digits and an optional letter.
 */
const FLIGHT_NUMBER = /^((?=[A-Z0-9]?[A-Z])[A-Z0-9]{2}|[A-Z]{3})(\d{1,4}[A-Z]?)$/;
/** Includes invisible characters, which can come along when a number is pasted from an email. */
const SEPARATORS = /[\s\p{Pd}\p{Cf}./]/gu;

/** Accepts the ways people write flight numbers: "ba2490", "BA-2490" or "BA 2490". */
export function parseFlightNumber(input: string): FlightNumber | null {
  const match = FLIGHT_NUMBER.exec(compact(input));
  if (!match || Number.parseInt(match[2], 10) === 0) return null;
  return { airlineCode: match[1], number: match[2] };
}

/** Digits on their own mean the guest left out the airline's letters. */
export function isMissingAirlineCode(input: string): boolean {
  return /^\d{1,4}$/.test(compact(input));
}

function compact(input: string): string {
  return input.normalize('NFKC').toUpperCase().replace(SEPARATORS, '');
}
