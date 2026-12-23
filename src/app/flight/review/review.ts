import { Location } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../auth/auth';
import { Icon } from '../../ui/icon';
import { Notice } from '../../ui/notice';
import { PageHeading } from '../../ui/page-heading';
import { FlightApi, type SendOutcome } from '../flight-api';
import { FlightTicket } from '../flight-ticket/flight-ticket';
import { Trip } from '../trip';

const STILL_WORKING_AFTER = 5_000;

const PROBLEMS: Record<Exclude<SendOutcome, 'sent' | 'signed-out'>, string> = {
  'too-many':
    'You’ve sent a lot of details in a short time. Nothing you typed is lost. Wait an hour, then try again.',
  refused:
    'The resort’s system didn’t accept these details. Check each one, change anything that’s wrong, then send again.',
  offline:
    'You seem to be offline. Your details are still here, so try again once you’re connected.',
  'not-confirmed':
    'We couldn’t confirm the resort received your details. Nothing you typed is lost. Try again.',
  unknown:
    'This is taking too long, so we don’t know if your details reached the resort. It’s safe to send them again.',
  'not-verified':
    'Your email address isn’t verified, so we can’t send your details. Sign out, then sign in another way.',
};

@Component({
  selector: 'app-review',
  imports: [FlightTicket, Icon, Notice, PageHeading],
  templateUrl: './review.html',
  styleUrl: './review.css',
})
export class Review {
  private readonly api = inject(FlightApi);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly trip = inject(Trip);

  /** The same as the browser's own back button or a swipe, so all three agree. */
  protected readonly location = inject(Location);

  protected readonly details = this.trip.ready;
  protected readonly sending = signal(false);
  protected readonly stillWorking = signal(false);
  protected readonly problem = signal<string | null>(null);

  /** The button stays focusable while sending, so this check stops a double tap. */
  protected async send(): Promise<void> {
    const details = this.details();
    if (!details || this.sending()) return;

    this.sending.set(true);
    this.problem.set(null);
    const timer = setTimeout(() => this.stillWorking.set(true), STILL_WORKING_AFTER);

    const outcome = await this.api.send(details);

    clearTimeout(timer);
    this.stillWorking.set(false);
    this.sending.set(false);

    if (outcome === 'sent') {
      this.trip.markSent(details);
      // Replacing this page means "Back" cannot send the same details twice.
      await this.router.navigateByUrl('/flight/done', { replaceUrl: true });
    } else if (outcome === 'signed-out') {
      await this.auth.endSession();
    } else {
      this.problem.set(PROBLEMS[outcome]);
    }
  }
}
