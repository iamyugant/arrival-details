import type { SubmitErrorCode } from '../../shared/submit-error';
import { type FlightInfoPayload, flightInfoSchema } from '../../shared/flight-info';

export class SubmitError extends Error {
  constructor(
    readonly code: SubmitErrorCode,
    message: string,
    readonly upstreamStatus?: number,
  ) {
    super(message);
  }
}

export interface Caller {
  emailVerified: boolean;
}

export interface FlightApi {
  url: string;
  token: string;
  candidate: string;
  timeoutMs: number;
}

/** Every check that protects the resort runs here, because the browser cannot be trusted. */
export async function submitFlightInfo(
  caller: Caller | null,
  data: unknown,
  api: FlightApi,
): Promise<void> {
  if (!caller) throw new SubmitError('unauthenticated', 'Sign in first.');
  if (!caller.emailVerified) throw new SubmitError('permission-denied', 'Verify your email first.');

  const details = flightInfoSchema.safeParse(data);
  if (!details.success) throw new SubmitError('invalid-argument', 'Check the flight details.');

  await sendToResort(details.data, api);
}

async function sendToResort(details: FlightInfoPayload, api: FlightApi): Promise<void> {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(api.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        token: api.token,
        candidate: api.candidate,
      },
      body: JSON.stringify(details),
      signal: AbortSignal.timeout(api.timeoutMs),
      // Following a redirect would hand the token to another address.
      redirect: 'error',
    });
    body = await response.json().catch((error: unknown) => {
      if (isTimeout(error)) throw error;
      return null;
    });
  } catch (error) {
    throw isTimeout(error)
      ? new SubmitError('deadline-exceeded', 'The resort did not answer in time.')
      : new SubmitError('unavailable', 'The resort could not be reached.');
  }

  // Success needs both, so an unexpected reply is never shown to a guest as "all done".
  if (response.ok && body === true) return;

  throw response.status === 422
    ? new SubmitError('failed-precondition', 'The resort refused the details.', response.status)
    : new SubmitError('unavailable', 'The resort sent an unexpected reply.', response.status);
}

function isTimeout(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'TimeoutError';
}
