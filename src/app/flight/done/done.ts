import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CopyButton } from '../../ui/copy-button';
import { PageHeading } from '../../ui/page-heading';
import { describeFlight, summarize } from '../flight-summary';
import { FlightTicket } from '../flight-ticket/flight-ticket';
import { Trip } from '../trip';

@Component({
  selector: 'app-done',
  imports: [CopyButton, FlightTicket, PageHeading],
  templateUrl: './done.html',
  styleUrl: './done.css',
})
export class Done {
  private readonly trip = inject(Trip);
  private readonly router = inject(Router);

  protected readonly details = this.trip.sent;
  /** The app sends no email, so this is how a guest keeps or shares what they sent. */
  protected readonly detailsAsText = computed(() => {
    const details = this.details();
    return [...(details ? [details] : []), ...this.trip.earlier()]
      .map((flight) =>
        summarize(flight)
          .map(({ label, value }) => `${label}: ${value}`)
          .join('\n'),
      )
      .join('\n\n');
  });
  protected readonly earlier = computed(() => this.trip.earlier().map(describeFlight));

  protected async updateFlight(): Promise<void> {
    this.trip.startUpdate();
    await this.router.navigateByUrl('/flight');
  }

  protected async addFlight(): Promise<void> {
    this.trip.startAnother();
    await this.router.navigateByUrl('/flight');
  }
}
