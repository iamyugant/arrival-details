/**
 * Short animations that follow something the guest did. A new one adds to one that is still
 * running, so quick taps don't make anything jump back.
 */

/** Marks a mistake. Always show a message as well, because the shake can't say what is wrong. */
export function shake(...elements: (Element | null)[]): void {
  play(elements, { translate: ['0', '-6px', '5px', '-3px', '2px', '0'] }, 320);
}

/** Moves a number in from the side it is counting towards. */
export function countTo(element: Element, step: 1 | -1): void {
  play([element], { translate: [`0 ${step * 5}px`, '0'] }, 140);
}

function play(elements: (Element | null)[], frames: PropertyIndexedKeyframes, duration: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const element of elements)
    element?.animate(frames, { duration, easing: 'ease-out', composite: 'add' });
}
