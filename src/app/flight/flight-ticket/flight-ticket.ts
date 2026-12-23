import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { FlightInfoPayload } from '../../../../shared/flight-info';
import { summarize } from '../flight-summary';

/** Reads the details back before they are sent, and shows what was sent afterwards. */
@Component({
  selector: 'app-flight-ticket',
  imports: [RouterLink],
  templateUrl: './flight-ticket.html',
  styleUrl: './flight-ticket.css',
})
export class FlightTicket {
  readonly details = input.required<FlightInfoPayload>();
  /** Adds a "Change" link to each row. */
  readonly editable = input(false);
  /** Stamps the ticket. */
  readonly sent = input(false);

  protected readonly rows = computed(() => summarize(this.details()));
}
