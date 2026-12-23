import { Component, computed, input } from '@angular/core';
import { Icon } from './icon';

const STEPS = ['Sign in', 'Flight details', 'Check', 'Confirmed'];

/** Where the guest is in the whole journey. The current step is announced by screen readers. */
@Component({
  selector: 'app-steps',
  imports: [Icon],
  template: `
    <ol aria-label="Your progress">
      @for (step of steps(); track step.name) {
        <li [class]="step.state" [attr.aria-current]="step.state === 'current' ? 'step' : null">
          <span class="dot" aria-hidden="true">
            @if (step.state === 'done') {
              <app-icon name="check" />
            } @else {
              {{ $index + 1 }}
            }
          </span>
          {{ step.name }}
          @if (step.state === 'done') {
            <span class="visually-hidden">, done</span>
          }
        </li>
      }
    </ol>
  `,
  styles: `
    ol {
      /* Grows with the guest's text size, so the number always fits. */
      --dot: max(var(--between), 1.4rem);

      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      margin: 0 0 var(--between);
      padding: 0;
      list-style: none;
      font-size: 0.8125rem;
      line-height: 1.3;
      text-align: center;
      color: var(--ink-soft);
    }

    li {
      position: relative;
      display: grid;
      justify-items: center;
      align-content: start;
      gap: var(--inside);
      min-width: 0;
      overflow-wrap: anywhere;
      hyphens: auto;
    }

    /* The line to the next step, with the same gap at both ends. */
    li:not(:last-child)::before {
      content: '';
      position: absolute;
      top: calc(var(--dot) / 2 - 1px);
      right: calc(-50% + var(--dot) / 2 + var(--inside));
      left: calc(50% + var(--dot) / 2 + var(--inside));
      border-top: 2px solid var(--line);
    }

    .dot {
      display: grid;
      place-items: center;
      width: var(--dot);
      height: var(--dot);
      border-radius: 50%;
      background: var(--accent-soft);
      font-weight: 700;
      transition: background-color 250ms;
    }

    .dot app-icon {
      scale: 0.75;
    }

    .current {
      font-weight: 700;
      color: var(--ink);
    }

    .current .dot {
      background: var(--accent);
      color: #fff;
    }

    .done .dot {
      background: var(--done);
      color: #fff;
    }
  `,
})
export class Steps {
  /** Counted from 1. One past the last means everything is done. */
  readonly current = input.required<number>();
  protected readonly steps = computed(() =>
    STEPS.map((name, index) => {
      const number = index + 1;
      const state =
        number < this.current() ? 'done' : number === this.current() ? 'current' : 'to-do';
      return { name, state };
    }),
  );
}
