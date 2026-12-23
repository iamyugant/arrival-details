import { Component, ElementRef, afterNextRender, inject, input } from '@angular/core';

@Component({
  selector: 'app-notice',
  template: `<ng-content />`,
  host: {
    '[class.problem]': 'tone() === "problem"',
    '[attr.role]': 'tone() === "problem" ? "alert" : "status"',
  },
  styles: `
    :host {
      display: block;
      padding: var(--card);
      scroll-margin: var(--card);
      border-radius: var(--radius);
      background: var(--notice);
      color: var(--ink);
      animation: arrive 200ms var(--ease-out);
    }

    :host(.problem) {
      background: var(--problem-soft);
      box-shadow: inset 0 0 0 1px var(--problem);
    }
  `,
})
export class Notice {
  readonly tone = input<'info' | 'problem'>('info');

  constructor() {
    const notice = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => notice.scrollIntoView({ block: 'nearest' }));
  }
}
