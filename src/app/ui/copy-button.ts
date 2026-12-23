import { Component, computed, input, signal } from '@angular/core';
import { Icon } from './icon';

const SAY_COPIED_FOR = 2_000;
const MESSAGES = { copied: 'Copied', failed: 'Couldn’t copy' };

/** Copies some text, and says so where the guest is already looking. */
@Component({
  selector: 'app-copy-button',
  imports: [Icon],
  template: `
    <button type="button" class="button button-quiet" (click)="copy()">
      <span class="icons" [class.copied]="result() === 'copied'">
        <app-icon name="copy" />
        <app-icon name="check" />
      </span>
      {{ message() ?? label() }}
    </button>
    <span class="visually-hidden" role="status">{{ message() }}</span>
  `,
  styles: `
    button {
      width: 100%;
    }

    .icons {
      display: grid;
      color: var(--accent);
    }

    /* Both icons share one spot, so one can turn into the other. */
    app-icon {
      grid-area: 1 / 1;
      transition:
        opacity 200ms,
        filter 200ms,
        scale 200ms var(--ease-out);
    }

    .icons:not(.copied) app-icon:last-child,
    .copied app-icon:first-child {
      opacity: 0;
      filter: blur(4px);
      scale: 0.5;
    }

    .copied {
      color: var(--done);
    }
  `,
})
export class CopyButton {
  readonly label = input.required<string>();
  readonly text = input.required<string>();

  protected readonly result = signal<keyof typeof MESSAGES | null>(null);
  protected readonly message = computed(() => {
    const result = this.result();
    return result && MESSAGES[result];
  });
  private timer?: ReturnType<typeof setTimeout>;

  protected async copy(): Promise<void> {
    clearTimeout(this.timer);
    try {
      await navigator.clipboard.writeText(this.text());
      this.result.set('copied');
    } catch {
      this.result.set('failed');
    }
    this.timer = setTimeout(() => this.result.set(null), SAY_COPIED_FOR);
  }
}
