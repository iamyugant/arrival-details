import { FirebaseError } from 'firebase/app';

/** Turns a Firebase error into something a guest can act on, or `null` if they simply cancelled. */
export function signInErrorMessage(error: unknown): string | null {
  switch (error instanceof FirebaseError ? error.code : '') {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return null;
    // One message for all of these, so the page never reveals which addresses have accounts.
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-email':
      return 'That email and password don’t match. Check both and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes, then try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow pop-ups for this site, or use your email and password.';
    case 'auth/network-request-failed':
      return 'We couldn’t connect. Check your internet connection and try again.';
    case 'auth/user-disabled':
      return 'This account has been turned off. Use a different one.';
    default:
      return 'We couldn’t sign you in. Try again, or use the other way to sign in.';
  }
}
