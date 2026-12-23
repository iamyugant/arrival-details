import { Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Auth } from './auth/auth';
import { Trip } from './flight/trip';
import { Photo } from './photo/photo';
import { Icon } from './ui/icon';
import { Steps } from './ui/steps';

@Component({
  selector: 'app-root',
  imports: [Icon, Photo, RouterOutlet, Steps],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly trip = inject(Trip);

  /** Each page's route says which step it is. The error pages aren't one. */
  protected readonly step = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.routerState.snapshot.root.firstChild?.data['step'] as number),
    ),
  );

  constructor() {
    // Guards only run on navigation, so this covers a session that ends while a page is open.
    let wasSignedIn = false;
    effect(() => {
      const isSignedIn = this.auth.account() !== null;
      if (wasSignedIn && !isSignedIn) void this.leave();
      wasSignedIn = isSignedIn;
    });
  }

  protected signOut(): Promise<void> {
    return this.auth.signOut();
  }

  private async leave(): Promise<void> {
    if (this.auth.sessionExpired()) {
      const queryParams = { expired: '', next: this.router.url };
      await this.router.navigate(['/sign-in'], { queryParams, replaceUrl: true });
      return;
    }
    // Signing out in one tab signs out every tab, so each of them forgets the guest's details.
    this.trip.clear();
    if (this.router.url.startsWith('/flight')) await this.router.navigateByUrl('/sign-in');
  }
}
