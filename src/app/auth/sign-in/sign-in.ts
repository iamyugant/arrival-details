import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import * as z from 'zod/mini';
import { Field } from '../../ui/field';
import { FieldControl } from '../../ui/field-control';
import { Icon } from '../../ui/icon';
import { Notice } from '../../ui/notice';
import { PageHeading } from '../../ui/page-heading';
import { focusFirstInvalid } from '../../ui/focus-first-invalid';
import { matches } from '../../ui/matches';
import { shake } from '../../ui/motion';
import { SteadyButtons } from '../../ui/steady-buttons';
import { Auth } from '../auth';
import { safeReturnUrl } from '../auth-guard';
import { signInErrorMessage } from '../sign-in-error';

type SignInMethod = 'google' | 'password';

@Component({
  selector: 'app-sign-in',
  imports: [ReactiveFormsModule, Field, FieldControl, Icon, Notice, PageHeading, SteadyButtons],
  templateUrl: './sign-in.html',
  styleUrl: './sign-in.css',
})
export class SignIn {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  /** Query parameters, bound by the router. */
  readonly next = input<string>();
  readonly expired = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', matches(z.email('Enter your email address, for example name@example.com'))],
    password: ['', matches(z.string().check(z.minLength(1, 'Enter your password')))],
  });
  protected readonly submitted = signal(false);
  protected readonly passwordShown = signal(false);
  protected readonly signingIn = signal<SignInMethod | null>(null);
  /** Shown beside whichever way of signing in went wrong. */
  protected readonly error = signal<{ method: SignInMethod; message: string } | null>(null);

  protected signInWithGoogle(): Promise<void> {
    return this.signIn('google', () => this.auth.signInWithGoogle());
  }

  protected async signInWithPassword(formElement: HTMLFormElement): Promise<void> {
    this.submitted.set(true);
    // Hide it before sending, so the browser treats it as a password and not as ordinary text.
    this.passwordShown.set(false);
    if (this.form.invalid) {
      focusFirstInvalid(formElement, this.form);
      return;
    }
    const { email, password } = this.form.getRawValue();
    await this.signIn('password', () => this.auth.signInWithPassword(email.trim(), password));
    if (this.error()) letGuestRetype(formElement);
  }

  private async signIn(method: SignInMethod, attempt: () => Promise<void>): Promise<void> {
    if (this.signingIn()) return;
    this.signingIn.set(method);
    this.error.set(null);
    try {
      await attempt();
      await this.router.navigateByUrl(safeReturnUrl(this.next() ?? null), { replaceUrl: true });
    } catch (error) {
      const message = signInErrorMessage(error);
      this.error.set(message ? { method, message } : null);
    } finally {
      this.signingIn.set(null);
    }
  }
}

/** Both fields shake, because we never say which one was wrong. */
function letGuestRetype(formElement: HTMLFormElement): void {
  shake(...formElement.querySelectorAll('input'));
  const password = formElement.querySelector<HTMLInputElement>('[formControlName="password"]');
  password?.focus();
  password?.select();
}
