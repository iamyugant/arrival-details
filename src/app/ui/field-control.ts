import { Directive, inject } from '@angular/core';
import { Field } from './field';

/** Connects an input to its field's label, hint and error for screen readers. */
@Directive({
  selector: '[appFieldControl]',
  host: {
    class: 'control',
    '[id]': 'field.id',
    '[attr.aria-describedby]': 'field.describedBy()',
    '[attr.aria-invalid]': 'field.error() ? true : null',
    '[attr.aria-required]': 'field.optional() ? null : true',
  },
})
export class FieldControl {
  protected readonly field = inject(Field);
}
