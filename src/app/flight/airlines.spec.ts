import { airlineForFlight, airlineMismatch } from './airlines';

describe('airlines', () => {
  it('knows the airline from the flight number', () => {
    expect(airlineForFlight('dl 104')).toBe('Delta Air Lines');
    expect(airlineForFlight('ZZ 104')).toBeNull();
    expect(airlineForFlight('104')).toBeNull();
  });

  it('points out a different airline, but stays quiet when unsure', () => {
    expect(airlineMismatch('BA 2490', 'iberia')).toContain('BA is usually British Airways');
    expect(airlineMismatch('BA 2490', 'British Airways')).toBeNull();
    expect(airlineMismatch('BA 2490', 'My Local Airline')).toBeNull();
    expect(airlineMismatch('ZZ 1', 'Iberia')).toBeNull();
  });
});
