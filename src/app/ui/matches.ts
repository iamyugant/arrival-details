import type { AbstractControl, ValidatorFn } from '@angular/forms';
import type { ZodMiniType } from 'zod/mini';

/** Uses a shared Zod rule as an Angular validator. The error's `message` is what the guest reads. */
export function matches(rule: ZodMiniType): ValidatorFn {
  return ({ value }: AbstractControl) => {
    const result = rule.safeParse(value);
    return result.success ? null : { message: result.error.issues[0].message };
  };
}
