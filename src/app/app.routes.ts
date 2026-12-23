import type { Routes } from '@angular/router';
import { authGuard, signedOutGuard } from './auth/auth-guard';
import { ErrorPage } from './error-page/error-page';
import { readyToSendGuard, sentGuard } from './flight/trip-guards';

export const routes: Routes = [
  {
    path: 'sign-in',
    title: 'Sign in – Arrival Details',
    data: { step: 1 },
    canActivate: [signedOutGuard],
    loadComponent: () => import('./auth/sign-in/sign-in').then((m) => m.SignIn),
  },
  {
    path: 'flight',
    title: 'Your flight – Arrival Details',
    data: { step: 2 },
    canActivate: [authGuard],
    loadComponent: () => import('./flight/flight-form/flight-form').then((m) => m.FlightForm),
  },
  {
    path: 'flight/review',
    title: 'Check your details – Arrival Details',
    data: { step: 3 },
    canActivate: [readyToSendGuard],
    loadComponent: () => import('./flight/review/review').then((m) => m.Review),
  },
  {
    path: 'flight/done',
    title: 'All done – Arrival Details',
    // One past the last step, so all of them are ticked.
    data: { step: 5 },
    canActivate: [sentGuard],
    loadComponent: () => import('./flight/done/done').then((m) => m.Done),
  },
  { path: '', pathMatch: 'full', redirectTo: 'flight' },
  // Part of the first download, because it has to work when nothing else can be fetched.
  { path: 'not-loaded', title: 'Page not loaded – Arrival Details', component: ErrorPage },
  {
    path: '**',
    title: 'Page not found – Arrival Details',
    component: ErrorPage,
    data: { notFound: true },
  },
];
