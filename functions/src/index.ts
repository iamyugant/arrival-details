import { logger } from 'firebase-functions';
import { defineSecret, defineString } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/https';
import { allowPerHour } from './rate-limit';
import { SubmitError, submitFlightInfo } from './submit-flight-info';

const flightApiToken = defineSecret('FLIGHT_API_TOKEN');
const flightApiUrl = defineString('FLIGHT_API_URL');
const candidateName = defineString('CANDIDATE_NAME');

const isEmulator = process.env['FUNCTIONS_EMULATOR'] === 'true';
const project = process.env['GCLOUD_PROJECT'];
const allowedOrigins = [
  `https://${project}.web.app`,
  `https://${project}.firebaseapp.com`,
  ...(isEmulator ? [/^http:\/\/(localhost|127\.0\.0\.1):\d+$/] : []),
];

/** Leaves room for several people sharing one sign-in. The browser tests need more than this. */
const isAllowed = allowPerHour(isEmulator ? Infinity : 60);

/**
 * Sends a guest's flight details to the resort. The endpoint's token stays here, so it never
 * reaches the browser. Time limits are nested: endpoint 10s, browser 20s, function 30s.
 */
export const sendFlightInfo = onCall(
  {
    region: 'us-central1',
    cors: allowedOrigins,
    secrets: [flightApiToken],
    maxInstances: 5,
    timeoutSeconds: 30,
  },
  async ({ auth, data }) => {
    const startedAt = Date.now();
    // Only outcomes are logged. Flight details and names are personal data.
    const log = (outcome: string, upstreamStatus?: number) =>
      logger.info('Flight submission', {
        outcome,
        upstreamStatus: upstreamStatus ?? null,
        durationMs: Date.now() - startedAt,
      });

    try {
      if (auth && !isAllowed(auth.uid)) {
        throw new SubmitError('resource-exhausted', 'Too many tries. Wait an hour.');
      }
      await submitFlightInfo(
        auth ? { emailVerified: auth.token.email_verified === true } : null,
        data,
        {
          url: flightApiUrl.value(),
          token: flightApiToken.value(),
          candidate: candidateName.value(),
          timeoutMs: 10_000,
        },
      );
      log('sent');
      return { sent: true };
    } catch (error) {
      if (!(error instanceof SubmitError)) throw error;
      log(error.code, error.upstreamStatus);
      throw new HttpsError(error.code, error.message);
    }
  },
);
