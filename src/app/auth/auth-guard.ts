import { inject } from '@angular/core';
import { type CanActivateFn, Router, type UrlTree } from '@angular/router';
import { Auth } from './auth';

export const HOME = '/flight';

/**
 * Sends signed-out guests to sign in, then back to where they were going. This is a
 * convenience for guests. The Cloud Function refuses any request without a valid sign-in.
 */
export const authGuard: CanActivateFn = (_route, { url }) => signedInOrRedirect(url);

/** The check behind `authGuard`, for guards that need sign-in settled before their own check. */
export async function signedInOrRedirect(url: string): Promise<true | UrlTree> {
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.ready();
  return auth.account() ? true : router.createUrlTree(['/sign-in'], { queryParams: { next: url } });
}

export const signedOutGuard: CanActivateFn = async (route) => {
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.ready();
  return auth.account() ? router.parseUrl(safeReturnUrl(route.queryParamMap.get('next'))) : true;
};

/** Only accepts paths inside this app, so a crafted link cannot send guests to another site. */
export function safeReturnUrl(url: string | null): string {
  return url && /^\/flight(?:[/?#]|$)/.test(url) ? url : HOME;
}
