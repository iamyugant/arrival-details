import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeading } from '../ui/page-heading';

/** For an address that doesn't exist, and for a page that failed to download. */
@Component({
  selector: 'app-error-page',
  imports: [PageHeading, RouterLink],
  templateUrl: './error-page.html',
  styleUrl: './error-page.css',
})
export class ErrorPage {
  /** Set by the route. */
  readonly notFound = input(false);
  protected readonly paused = signal(false);

  /** The page before this one is still in the address bar, so this goes back to it. */
  protected reload(): void {
    location.reload();
  }
}
