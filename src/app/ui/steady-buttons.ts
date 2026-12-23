import { Directive } from '@angular/core';

/**
 * Keeps the cursor in the current field while a button in the form is pressed. Leaving the field can
 * show an error, which would move the button away before the press ends and lose the click.
 */
@Directive({
  selector: 'form[appSteadyButtons]',
  host: { '(mousedown)': 'keepFocus($event)' },
})
export class SteadyButtons {
  protected keepFocus(event: MouseEvent): void {
    if ((event.target as Element).closest('button, summary')) event.preventDefault();
  }
}
