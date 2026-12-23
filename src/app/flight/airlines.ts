import { parseFlightNumber } from '../../../shared/flight-number';

/**
 * Common airlines by IATA code. Used for suggestions and to fill in the airline, never to refuse
 * one: guests can type any name.
 */
export const AIRLINES: Readonly<Record<string, string>> = {
  A3: 'Aegean Airlines',
  AA: 'American Airlines',
  AC: 'Air Canada',
  AD: 'Azul',
  AF: 'Air France',
  AI: 'Air India',
  AM: 'Aeromexico',
  AR: 'Aerolíneas Argentinas',
  AS: 'Alaska Airlines',
  AV: 'Avianca',
  AY: 'Finnair',
  AZ: 'ITA Airways',
  B6: 'JetBlue',
  BA: 'British Airways',
  BR: 'EVA Air',
  BW: 'Caribbean Airlines',
  BY: 'TUI Airways',
  CA: 'Air China',
  CI: 'China Airlines',
  CM: 'Copa Airlines',
  CX: 'Cathay Pacific',
  CZ: 'China Southern Airlines',
  DE: 'Condor',
  DL: 'Delta Air Lines',
  EI: 'Aer Lingus',
  EK: 'Emirates',
  ET: 'Ethiopian Airlines',
  EY: 'Etihad Airways',
  F8: 'Flair Airlines',
  F9: 'Frontier Airlines',
  FI: 'Icelandair',
  FJ: 'Fiji Airways',
  FR: 'Ryanair',
  G3: 'GOL',
  G4: 'Allegiant Air',
  IB: 'Iberia',
  JL: 'Japan Airlines',
  KE: 'Korean Air',
  KL: 'KLM',
  LA: 'LATAM Airlines',
  LH: 'Lufthansa',
  LO: 'LOT Polish Airlines',
  LS: 'Jet2',
  LX: 'SWISS',
  MU: 'China Eastern Airlines',
  MX: 'Breeze Airways',
  NH: 'ANA',
  NZ: 'Air New Zealand',
  OS: 'Austrian Airlines',
  PD: 'Porter Airlines',
  QF: 'Qantas',
  QR: 'Qatar Airways',
  SK: 'SAS',
  SN: 'Brussels Airlines',
  SQ: 'Singapore Airlines',
  SV: 'Saudia',
  SY: 'Sun Country Airlines',
  TG: 'Thai Airways',
  TK: 'Turkish Airlines',
  TP: 'TAP Air Portugal',
  TS: 'Air Transat',
  U2: 'easyJet',
  UA: 'United Airlines',
  UX: 'Air Europa',
  VA: 'Virgin Australia',
  VS: 'Virgin Atlantic',
  VY: 'Vueling',
  WN: 'Southwest Airlines',
  WS: 'WestJet',
  XP: 'Avelo Airlines',
  Y4: 'Volaris',
};

export const AIRLINE_NAMES = Object.values(AIRLINES).sort((a, b) => a.localeCompare(b));

export function airlineForFlight(flightNumber: string): string | null {
  const flight = parseFlightNumber(flightNumber);
  return (flight && AIRLINES[flight.airlineCode]) ?? null;
}

/**
 * Points out a flight number that usually belongs to another airline. The guest can still continue,
 * because airlines often sell seats on each other's flights.
 */
export function airlineMismatch(flightNumber: string, airline: string): string | null {
  const usual = airlineForFlight(flightNumber);
  const chosen = AIRLINE_NAMES.find((name) => name.toLowerCase() === airline.trim().toLowerCase());
  if (!usual || !chosen || usual === chosen) return null;

  const code = parseFlightNumber(flightNumber)?.airlineCode;
  return `${code} is usually ${usual}, but you entered ${chosen}. That can be right for shared flights, so check your ticket.`;
}
