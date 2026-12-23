import { InjectionToken, inject } from '@angular/core';
import { type Functions, connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { environment } from '../environments/environment';
import { FIREBASE_APP } from './firebase';

/** Apart from `firebase.ts`, so the first page doesn't download what only sending needs. */
export const FIREBASE_FUNCTIONS = new InjectionToken<Functions>('FIREBASE_FUNCTIONS', {
  factory: () => {
    const functions = getFunctions(inject(FIREBASE_APP), 'us-central1');
    if (environment.useEmulators) connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    return functions;
  },
});
