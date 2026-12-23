/** Error codes the function returns, and what the app may conclude from each one. */
export type SubmitErrorCode =
  | 'unauthenticated' // No valid sign-in.
  | 'permission-denied' // Signed in, but the email address is not verified.
  | 'resource-exhausted' // Too many tries by this guest. Nothing was sent.
  | 'invalid-argument' // Our own rules refused the details. Nothing was sent.
  | 'failed-precondition' // The resort's endpoint refused the details.
  | 'unavailable' // The endpoint failed or could not be reached.
  | 'deadline-exceeded'; // No answer in time, so the details may or may not have arrived.
