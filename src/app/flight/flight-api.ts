import { Service, inject } from '@angular/core';
import { FirebaseError } from 'firebase/app';
import { httpsCallable } from 'firebase/functions';
import type { FlightInfoPayload } from '../../../shared/flight-info';
import type { SubmitErrorCode } from '../../../shared/submit-error';
import { FIREBASE_FUNCTIONS } from '../firebase-functions';

/** How a send ended. `unknown` means the details may or may not have arrived. */
export type SendOutcome =
  | 'sent'
  | 'signed-out'
  | 'not-verified'
  | 'too-many'
  | 'refused'
  | 'offline'
  | 'not-confirmed'
  | 'unknown';

const OUTCOMES: Record<SubmitErrorCode, SendOutcome> = {
  unauthenticated: 'signed-out',
  'permission-denied': 'not-verified',
  'resource-exhausted': 'too-many',
  'invalid-argument': 'refused',
  'failed-precondition': 'refused',
  unavailable: 'not-confirmed',
  'deadline-exceeded': 'unknown',
};

@Service()
export class FlightApi {
  private readonly sendFlightInfo = httpsCallable<FlightInfoPayload, { sent: boolean }>(
    inject(FIREBASE_FUNCTIONS),
    'sendFlightInfo',
    { timeout: 20_000 },
  );

  async send(details: FlightInfoPayload): Promise<SendOutcome> {
    try {
      const { data } = await this.sendFlightInfo(details);
      return data.sent ? 'sent' : 'not-confirmed';
    } catch (error) {
      return outcomeOf(error);
    }
  }
}

function outcomeOf(error: unknown): SendOutcome {
  const code = error instanceof FirebaseError ? error.code.replace('functions/', '') : '';
  if (code in OUTCOMES) return OUTCOMES[code as SubmitErrorCode];
  return navigator.onLine ? 'not-confirmed' : 'offline';
}
