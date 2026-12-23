import { Component, inject, signal } from '@angular/core';
import { Router, isActive } from '@angular/router';

/**
 * The van at the terminal, then the palm walk once the details are sent. Both are decoration, so
 * screen readers skip them. The credits are in the README.
 */
@Component({
  selector: 'app-photo',
  templateUrl: './photo.html',
  styleUrl: './photo.css',
  host: { '[class.arrived]': 'arrived()' },
})
export class Photo {
  private readonly router = inject(Router);

  protected readonly arrived = isActive('/flight/done', this.router);
  /** Fetches the second photo one page early, so it is ready to fade in. */
  protected readonly arrivingNext = isActive('/flight/review', this.router);

  protected readonly vanLoaded = signal(false);
  protected readonly palmsLoaded = signal(false);
}
