import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { HOME, signedInOrRedirect } from '../auth/auth-guard';
import { Trip } from './trip';

/** These pages only make sense at the right point in the trip, so anyone else starts at the form. */
export const readyToSendGuard = tripGuard((trip) => trip.ready() !== undefined);
export const sentGuard = tripGuard((trip) => trip.sent() !== undefined);

/** Guards in a list run side by side, so sign-in is checked here first rather than next to it. */
function tripGuard(isAllowed: (trip: Trip) => boolean): CanActivateFn {
  return async (_route, { url }) => {
    const trip = inject(Trip);
    const router = inject(Router);

    const signedIn = await signedInOrRedirect(url);
    if (signedIn !== true) return signedIn;
    return isAllowed(trip) || router.parseUrl(HOME);
  };
}
