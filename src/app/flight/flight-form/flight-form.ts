import { Component, ElementRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  type AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type ValidationErrors,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  describeDate,
  earliestArrival,
  isCalendarDate,
  latestArrivalDate,
} from '../../../../shared/calendar-date';
import {
  ARRIVAL_TIME_PASSED,
  LIMITS,
  flightInfoFields,
  flightInfoSchema,
  hasTimePassed,
} from '../../../../shared/flight-info';
import { Field } from '../../ui/field';
import { FieldControl } from '../../ui/field-control';
import { focusFirstInvalid } from '../../ui/focus-first-invalid';
import { Icon } from '../../ui/icon';
import { matches } from '../../ui/matches';
import { countTo, shake } from '../../ui/motion';
import { PageHeading } from '../../ui/page-heading';
import { ProgressBar } from '../../ui/progress-bar';
import { SteadyButtons } from '../../ui/steady-buttons';
import { AIRLINE_NAMES, airlineForFlight, airlineMismatch } from '../airlines';
import { spaced } from '../flight-summary';
import { type FlightDraft, Trip } from '../trip';

const EARLY_MORNING_ENDS = '05:00';
const SAY_COUNT_BELOW = 100;
const REQUIRED = {
  flightNumber: 'flight number',
  airline: 'airline',
  arrivalDate: 'arrival date',
  arrivalTime: 'arrival time',
  numOfGuests: 'number of guests',
} as const;
const REQUIRED_NAMES = Object.keys(REQUIRED) as (keyof typeof REQUIRED)[];

@Component({
  selector: 'app-flight-form',
  imports: [
    ReactiveFormsModule,
    Field,
    FieldControl,
    Icon,
    PageHeading,
    ProgressBar,
    SteadyButtons,
  ],
  templateUrl: './flight-form.html',
  styleUrl: './flight-form.css',
})
export class FlightForm {
  private readonly trip = inject(Trip);
  private readonly router = inject(Router);

  protected readonly airlineNames = AIRLINE_NAMES;
  protected readonly limits = LIMITS;
  protected readonly earliestDate = earliestArrival().date;
  protected readonly latestDate = latestArrivalDate(LIMITS.maxDaysAhead);

  protected readonly form = createForm(this.trip.draft());
  protected readonly submitted = signal(false);
  /** Most guests have nothing to add, so the comments start closed unless they are needed. */
  protected readonly showComments =
    Boolean(this.form.value.comments) || inject(ActivatedRoute).snapshot.fragment === 'comments';
  protected readonly isUpdate = this.trip.updating();
  protected readonly isAnother = !this.isUpdate && this.trip.sent() !== undefined;
  protected readonly alreadySent = [this.trip.sent(), ...this.trip.earlier()]
    .filter((flight) => flight !== undefined)
    .map(({ flightNumber }) => spaced(flightNumber))
    .join(', ');

  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.value });

  protected readonly required = REQUIRED_NAMES.length;
  /** What still needs a good answer, in words. */
  protected readonly missing = computed(() => {
    this.values();
    return REQUIRED_NAMES.filter((name) => this.form.controls[name].invalid).map(
      (name) => REQUIRED[name],
    );
  });
  protected readonly completed = computed(() => this.required - this.missing().length);

  /** The airline we filled in, so a corrected flight number can replace it but never a typed one. */
  private readonly filledAirline = signal<string | null>(null);
  protected readonly airlineWasFilled = computed(
    () => this.filledAirline() !== null && this.values().airline === this.filledAirline(),
  );
  protected readonly mismatch = computed(() =>
    airlineMismatch(this.values().flightNumber ?? '', this.values().airline ?? ''),
  );

  protected readonly dateInWords = computed(() => {
    const date = this.values().arrivalDate ?? '';
    return isCalendarDate(date) ? describeDate(date) : null;
  });
  protected readonly landsOvernight = computed(() => {
    const time = this.values().arrivalTime;
    const isValid = this.form.controls.arrivalTime.valid;
    return Boolean(time && time < EARLY_MORNING_ENDS && isValid && this.dateInWords());
  });
  protected readonly commentsUsed = computed(() => (this.values().comments ?? '').trim().length);
  /** Everyone can see the count, but hearing it after every letter would be tiring. */
  protected readonly commentsLeft = computed(() => {
    const left = LIMITS.commentsLength - this.commentsUsed();
    if (left >= SAY_COUNT_BELOW) return null;
    const characters = Math.abs(left) === 1 ? 'character' : 'characters';
    return `${Math.abs(left)} ${characters} ${left < 0 ? 'too many' : 'left'}`;
  });

  constructor() {
    const { arrivalDate, arrivalTime, flightNumber } = this.form.controls;
    // Whether a time has passed depends on the date.
    arrivalDate.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => arrivalTime.updateValueAndValidity());
    this.checkArrival();

    flightNumber.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((value) => this.fillAirline(value));
    this.form.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.trip.keepDraft(this.form.getRawValue()));

    this.focusFieldFromFragment();
  }

  protected changeGuests(step: 1 | -1, input: HTMLElement): void {
    const { numOfGuests } = this.form.controls;
    const next = Math.trunc(numOfGuests.value ?? 0) + step;
    const allowed = Math.min(Math.max(next, 1), LIMITS.maxGuests);
    if (allowed === numOfGuests.value) {
      shake(input);
      return;
    }
    numOfGuests.setValue(allowed);
    countTo(input, step);
  }

  protected async reviewDetails(formElement: HTMLFormElement): Promise<void> {
    this.submitted.set(true);
    this.checkArrival();
    const details = flightInfoSchema.safeParse(this.form.getRawValue());
    if (!details.success || this.form.invalid) {
      focusFirstInvalid(formElement, this.form);
      return;
    }
    this.trip.keepDraft(this.form.getRawValue());
    this.trip.readyToSend(details.data);
    await this.router.navigateByUrl('/flight/review');
  }

  /** Checks the arrival again, because the clock has moved on since the guest typed it. */
  private checkArrival(): void {
    this.form.controls.arrivalDate.updateValueAndValidity();
  }

  private fillAirline(flightNumber: string): void {
    const { airline } = this.form.controls;
    const usual = airlineForFlight(flightNumber);
    const isOurs = airline.value === '' || airline.value === this.filledAirline();
    if (!usual || !isOurs) return;

    this.filledAirline.set(usual);
    airline.setValue(usual);
  }

  /** "Change" links on the review page point at one field, such as `/flight#arrivalDate`. */
  private focusFieldFromFragment(): void {
    const field = inject(ActivatedRoute).snapshot.fragment;
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (!field || !(field in this.form.controls)) return;
    afterNextRender(() => page.querySelector<HTMLElement>(`[formControlName="${field}"]`)?.focus());
  }
}

function createForm(draft?: FlightDraft) {
  const text = (value = '') => ({ value, disabled: false });
  const options = (field: keyof typeof flightInfoFields) => ({
    nonNullable: true as const,
    validators: matches(flightInfoFields[field]),
  });
  return new FormGroup({
    flightNumber: new FormControl(text(draft?.flightNumber), options('flightNumber')),
    airline: new FormControl(text(draft?.airline), options('airline')),
    arrivalDate: new FormControl(text(draft?.arrivalDate), options('arrivalDate')),
    arrivalTime: new FormControl(text(draft?.arrivalTime), {
      nonNullable: true,
      validators: [matches(flightInfoFields.arrivalTime), notPassed],
    }),
    numOfGuests: new FormControl<number | null>(draft?.numOfGuests ?? null, {
      validators: matches(flightInfoFields.numOfGuests),
    }),
    comments: new FormControl(text(draft?.comments), options('comments')),
  });
}

function notPassed({ parent, value }: AbstractControl<string>): ValidationErrors | null {
  const date = (parent?.get('arrivalDate')?.value as string | undefined) ?? '';
  return value && hasTimePassed(date, value) ? { message: ARRIVAL_TIME_PASSED } : null;
}
