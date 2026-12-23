import { Component, computed, input } from '@angular/core';

const EYE =
  'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z';

/** Line icons on a 24 by 24 grid. */
const PATHS = {
  plane:
    'M22 12c0-1-1-1.7-2.4-1.7h-5L9.3 3H7l2.5 7.3H5.3L3.5 8H2l1 4-1 4h1.5l1.8-2.3h4.2L7 21h2.3l5.3-7.3h5C21 13.7 22 13 22 12Z',
  airline: 'M4 19.5 13 4h5l2 15.5zM9.5 13.5h9M12 9.5h6.5',
  calendar: 'M5 6h14v14H5zM5 10.5h14M9 3.5V7M15 3.5V7',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.5l3.5 2',
  guests:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.3M18.5 14.5c2 .8 3 2.6 3 5.5',
  comment: 'M4 5h16v11h-9l-5 4v-4H4z',
  back: 'M14.5 5 7.5 12l7 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  eye: EYE,
  eyeOff: `${EYE}M4 4l16 16`,
};

export type IconName = keyof typeof PATHS;

@Component({
  selector: 'app-icon',
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        [attr.d]="path()"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      flex: none;
      width: 1.2rem;
      height: 1.2rem;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => PATHS[this.name()]);
}
