import { DestroyRef, Service, inject, signal } from '@angular/core';
import {
  GoogleAuthProvider,
  type User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { FIREBASE_AUTH } from '../firebase';

export interface Account {
  id: string;
  email: string;
}

@Service()
export class Auth {
  private readonly firebaseAuth = inject(FIREBASE_AUTH);
  private readonly currentAccount = signal<Account | null>(null);

  /** The signed-in guest, or `null`. Only settled once `ready()` resolves. */
  readonly account = this.currentAccount.asReadonly();

  /** Whether the server stopped accepting the session, rather than the guest signing out. */
  readonly sessionExpired = signal(false);

  constructor() {
    const stop = onAuthStateChanged(this.firebaseAuth, (user) =>
      this.currentAccount.set(toAccount(user)),
    );
    inject(DestroyRef).onDestroy(stop);
  }

  /** Waits for Firebase to restore a saved session, so nobody sees a flash of the sign-in page. */
  async ready(): Promise<void> {
    await this.firebaseAuth.authStateReady();
    this.currentAccount.set(toAccount(this.firebaseAuth.currentUser));
    if (this.firebaseAuth.currentUser) this.sessionExpired.set(false);
  }

  async signInWithGoogle(): Promise<void> {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(this.firebaseAuth, provider);
    await this.ready();
  }

  async signInWithPassword(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(this.firebaseAuth, email, password);
    await this.ready();
  }

  async signOut(): Promise<void> {
    await signOut(this.firebaseAuth);
  }

  /** For when the server no longer accepts this sign-in. The guest keeps what they typed. */
  async endSession(): Promise<void> {
    this.sessionExpired.set(true);
    await signOut(this.firebaseAuth);
  }
}

function toAccount(user: User | null): Account | null {
  return user && { id: user.uid, email: user.email ?? '' };
}
