import { Service, computed, effect, inject, linkedSignal } from '@angular/core';
import type { FlightInfoPayload } from '../../../shared/flight-info';
import { Auth } from '../auth/auth';

export interface FlightDraft {
  flightNumber: string;
  airline: string;
  arrivalDate: string;
  arrivalTime: string;
  numOfGuests: number | null;
  comments: string;
}

interface SavedTrip {
  accountId: string;
  draft?: FlightDraft;
  /** Checked details waiting for the guest to confirm. */
  ready?: FlightInfoPayload;
  sent?: FlightInfoPayload;
  /** Other flights sent before that one, for a group that arrives separately. */
  earlier?: FlightInfoPayload[];
  /** The form holds a new version of `sent`, rather than another flight. */
  updating?: boolean;
}

const STORAGE_KEY = 'trip';

/**
 * What the guest has typed and sent. It is kept for this browser tab only, because phones often
 * reload a page after someone switches apps to look up their flight number.
 */
@Service()
export class Trip {
  private readonly auth = inject(Auth);

  /** Starts again when a different person signs in, but survives signing back in as the same one. */
  private readonly saved = linkedSignal<string | undefined, SavedTrip | null>({
    source: () => this.auth.account()?.id,
    computation: (accountId, previous) => {
      if (!accountId) return previous?.value ?? null;
      const trip = previous?.value ?? readTrip();
      return trip?.accountId === accountId ? trip : { accountId };
    },
  });

  readonly draft = computed(() => this.saved()?.draft);
  readonly ready = computed(() => this.saved()?.ready);
  readonly sent = computed(() => this.saved()?.sent);
  readonly earlier = computed(() => this.saved()?.earlier ?? []);
  readonly updating = computed(() => this.saved()?.updating ?? false);

  constructor() {
    effect(() => {
      const trip = this.saved();
      if (trip) writeTrip(trip);
    });
  }

  keepDraft(draft: FlightDraft): void {
    this.update({ draft, ready: undefined });
  }

  readyToSend(ready: FlightInfoPayload): void {
    this.update({ ready });
  }

  markSent(sent: FlightInfoPayload): void {
    const previous = this.sent();
    const earlier = previous && !this.updating() ? [previous, ...this.earlier()] : this.earlier();
    this.update({ sent, earlier, draft: undefined, ready: undefined, updating: false });
  }

  /** Reopens the form with the details already sent, for a guest whose flight changed. */
  startUpdate(): void {
    const sent = this.sent();
    if (sent) this.update({ draft: { ...sent, comments: sent.comments ?? '' }, updating: true });
  }

  /** Opens an empty form, for someone in the group who lands on a different flight. */
  startAnother(): void {
    this.update({ draft: undefined, ready: undefined, updating: false });
  }

  /** Forgets everything, for a deliberate sign-out on what may be a shared device. */
  clear(): void {
    this.saved.set(null);
    removeTrip();
  }

  private update(changes: Partial<SavedTrip>): void {
    this.saved.update((trip) => trip && { ...trip, ...changes });
  }
}

function readTrip(): SavedTrip | null {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as SavedTrip | null;
  } catch {
    return null;
  }
}

function writeTrip(trip: SavedTrip): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trip));
  } catch {
    // Storage can be full or turned off. The trip still works from memory.
  }
}

function removeTrip(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing was stored.
  }
}
