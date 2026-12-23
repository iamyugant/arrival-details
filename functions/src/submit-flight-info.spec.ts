import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { submitFlightInfo } from './submit-flight-info';

const verified = { emailVerified: true };
const api = {
  url: 'https://resort.test/flights',
  token: 'secret',
  candidate: 'Ada',
  timeoutMs: 50,
};
const nextMonth = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
const details = {
  airline: ' British Airways ',
  arrivalDate: nextMonth,
  arrivalTime: '14:35',
  flightNumber: 'ba 2490',
  numOfGuests: 4,
};

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockResolvedValue(Response.json(true));
});
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('submitFlightInfo', () => {
  it('sends tidied details with the secret headers', async () => {
    await submitFlightInfo(verified, details, api);

    const [url, request] = fetchMock.mock.calls[0];
    expect(url).toBe(api.url);
    expect(request?.headers).toMatchObject({ token: 'secret', candidate: 'Ada' });
    expect(JSON.parse(request?.body as string)).toEqual({
      airline: 'British Airways',
      arrivalDate: nextMonth,
      arrivalTime: '14:35',
      flightNumber: 'BA2490',
      numOfGuests: 4,
    });
  });

  it('refuses a caller who is not signed in', async () => {
    await expect(submitFlightInfo(null, details, api)).rejects.toMatchObject({
      code: 'unauthenticated',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a caller whose email is not verified', async () => {
    await expect(submitFlightInfo({ emailVerified: false }, details, api)).rejects.toMatchObject({
      code: 'permission-denied',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // The real endpoint answers "true" to the first three, so nothing else would catch them.
  it.each([
    ['an empty body', {}],
    ['guests as text', { ...details, numOfGuests: '4' }],
    ['a date that is not a date', { ...details, arrivalDate: 'not a date' }],
    ['an unknown field', { ...details, isAdmin: true }],
    ['no body', null],
  ])('refuses %s without calling the resort', async (_name, data) => {
    await expect(submitFlightInfo(verified, data, api)).rejects.toMatchObject({
      code: 'invalid-argument',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a refusal', Response.json(false, { status: 422 }), 'failed-precondition'],
    ['a 200 that is not true', Response.json(false), 'unavailable'],
    ['a 200 that is not JSON', new Response('<html>'), 'unavailable'],
    ['a wrong token', new Response('Unauthorized', { status: 401 }), 'unavailable'],
    ['a server error', new Response('', { status: 500 }), 'unavailable'],
  ])('does not report success for %s', async (_name, response, code) => {
    fetchMock.mockResolvedValue(response);
    await expect(submitFlightInfo(verified, details, api)).rejects.toMatchObject({ code });
  });

  it('separates "no answer" from "could not connect"', async () => {
    fetchMock.mockRejectedValueOnce(new DOMException('Timed out', 'TimeoutError'));
    await expect(submitFlightInfo(verified, details, api)).rejects.toMatchObject({
      code: 'deadline-exceeded',
    });

    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(submitFlightInfo(verified, details, api)).rejects.toMatchObject({
      code: 'unavailable',
    });
  });
});
