import { describeDate, describeTime } from '../../../shared/calendar-date';
import type { FlightInfoPayload } from '../../../shared/flight-info';
import { parseFlightNumber } from '../../../shared/flight-number';

/** The details in full words, exactly as they were or will be sent. */
export function summarize(details: FlightInfoPayload) {
  const { airline, arrivalDate, arrivalTime, comments, flightNumber, numOfGuests } = details;
  return [
    { field: 'arrivalDate', label: 'Landing on', value: describeDate(arrivalDate), large: true },
    { field: 'arrivalTime', label: 'Local time', value: describeTime(arrivalTime), large: true },
    { field: 'flightNumber', label: 'Flight', value: spaced(flightNumber) },
    { field: 'airline', label: 'Airline', value: airline },
    {
      field: 'numOfGuests',
      label: 'Guests',
      value: numOfGuests === 1 ? '1 guest' : `${numOfGuests} guests`,
    },
    { field: 'comments', label: 'Comments', value: comments ?? 'None' },
  ];
}

/** "BA 2490, Friday, January 15, 2027 at 2:35 PM" */
export function describeFlight(details: FlightInfoPayload): string {
  const { arrivalDate, arrivalTime, flightNumber } = details;
  return `${spaced(flightNumber)}, ${describeDate(arrivalDate)} at ${describeTime(arrivalTime)}`;
}

/** "BA2490" as people write it, "BA 2490". */
export function spaced(flightNumber: string): string {
  const flight = parseFlightNumber(flightNumber);
  return flight ? `${flight.airlineCode} ${flight.number}` : flightNumber;
}
