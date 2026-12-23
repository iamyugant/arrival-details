import type { FormGroup } from '@angular/forms';
import { shake } from './motion';

/** Shakes every field with a problem and moves focus to the first one on the page. */
export function focusFirstInvalid(formElement: HTMLFormElement, form: FormGroup): void {
  const invalid = [...formElement.querySelectorAll<HTMLElement>('[formControlName]')].filter(
    (element) => form.get(element.getAttribute('formControlName') ?? '')?.invalid,
  );
  shake(...invalid);
  invalid[0]?.closest('details')?.setAttribute('open', '');
  invalid[0]?.focus();
}
