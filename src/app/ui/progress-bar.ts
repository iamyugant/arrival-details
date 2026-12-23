import { Component, input } from '@angular/core';

/** Fills from left to right. The words beside it say the same thing. */
@Component({
  selector: 'app-progress-bar',
  template: `<span [style.transform]="'scaleX(' + progress() + ')'"></span>`,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      display: block;
      overflow: hidden;
      height: 0.5rem;
      border-radius: 1rem;
      background: var(--accent-soft);
    }

    span {
      display: block;
      height: 100%;
      background: var(--accent);
      transform-origin: left;
      transition: transform 250ms var(--ease-out);
    }
  `,
})
export class ProgressBar {
  /** From 0 to 1. */
  readonly progress = input(0);
}
