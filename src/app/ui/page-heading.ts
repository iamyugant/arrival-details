import { Directive, ElementRef, afterNextRender, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

/** Moves focus to a new page's heading, so screen reader and keyboard users know it changed. */
@Directive({
  selector: 'h1[appPageHeading]',
  host: { tabindex: '-1' },
})
export class PageHeading {
  constructor() {
    const heading = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // The browser already announces the first page, and a fragment means a field takes focus.
    const isFirstPage = !inject(Router).navigated;
    const hasFragment = inject(ActivatedRoute).snapshot.fragment !== null;

    if (!isFirstPage && !hasFragment) afterNextRender(() => heading.focus());
  }
}
