import { Component, computed, input, linkedSignal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import type { AbstractControl } from '@angular/forms';
import { map, startWith, switchMap } from 'rxjs';
import { Icon, type IconName } from './icon';

let nextId = 0;

/** Label, hint and error for one input. Mark the projected input with `appFieldControl`. */
@Component({
  selector: 'app-field',
  template: `
    <label [for]="id">
      @if (icon(); as name) {
        <app-icon [name]="name" />
      }
      <span>
        {{ label() }}
        @if (optional()) {
          <span class="optional">(optional)</span>
        }
      </span>
      @if (complete()) {
        <svg class="tick" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="9" />
          <path d="m6 10.5 2.8 2.8L14 7.5" pathLength="1" />
        </svg>
      }
    </label>
    @if (hint(); as text) {
      <p class="hint" [id]="hintId">{{ text }}</p>
    }
    <ng-content />
    @if (error(); as message) {
      <p class="error" [id]="errorId">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path
            fill="currentColor"
            d="M10 1a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-1 4h2v6H9V5Zm0 8h2v2H9v-2Z"
          />
        </svg>
        {{ message }}
      </p>
    }
    <ng-content select="[appFieldNote]" />
  `,
  imports: [Icon],
  styleUrl: './field.css',
  host: { '[class.was-incomplete]': 'wasIncomplete()' },
})
export class Field {
  readonly label = input.required<string>();
  readonly control = input.required<AbstractControl>();
  readonly hint = input<string>();
  readonly optional = input(false);
  readonly icon = input<IconName>();
  /** Shows a tick, for a field whose answer has passed every check. */
  readonly complete = input(false);
  /** Only an answer completed while the page is open gets an animated tick. */
  protected readonly wasIncomplete = linkedSignal<boolean, boolean>({
    source: this.complete,
    computation: (complete, previous) => !complete || (previous?.value ?? false),
  });
  /** Shows every error, for a guest who has tried to continue. */
  readonly showError = input(false);

  readonly id = `field-${nextId++}`;
  protected readonly hintId = `${this.id}-hint`;
  protected readonly errorId = `${this.id}-error`;

  private readonly state = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) =>
        control.events.pipe(
          startWith(null),
          map(() => ({
            message: (control.errors?.['message'] as string | undefined) ?? null,
            left: control.touched && control.value !== '' && control.value !== null,
          })),
        ),
      ),
    ),
    { initialValue: { message: null, left: false } },
  );

  /** Before that, a mistake shows once the guest leaves the field, but never for an empty one. */
  readonly error = computed(() =>
    this.showError() || this.state().left ? this.state().message : null,
  );
  readonly describedBy = computed(
    () =>
      [this.hint() && this.hintId, this.error() && this.errorId].filter(Boolean).join(' ') || null,
  );
}
