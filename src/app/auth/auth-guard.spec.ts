import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { type Account, Auth } from './auth';
import { authGuard, safeReturnUrl, signedOutGuard } from './auth-guard';

@Component({ template: 'form' })
class Form {}

@Component({ template: 'sign in' })
class SignIn {}

describe('auth guards', () => {
  const account = signal<Account | null>(null);
  let finishRestoring: (restored: Account | null) => void;

  beforeEach(() => {
    account.set(null);
    const restored = new Promise<void>((resolve) => {
      finishRestoring = (value) => {
        account.set(value);
        resolve();
      };
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'flight', component: Form, canActivate: [authGuard] },
          { path: 'sign-in', component: SignIn, canActivate: [signedOutGuard] },
        ]),
        { provide: Auth, useValue: { account, ready: () => restored } },
      ],
    });
  });

  it('sends a signed-out guest to sign in, and remembers the page', async () => {
    finishRestoring(null);
    const harness = await RouterTestingHarness.create('/flight');
    expect(harness.routeNativeElement?.textContent).toBe('sign in');
    expect(TestBed.inject(Router).url).toBe('/sign-in?next=%2Fflight');
  });

  it('waits for a saved session instead of flashing the sign-in page', async () => {
    const opening = RouterTestingHarness.create('/flight');
    finishRestoring({ id: '1', email: 'guest@example.com' });
    expect((await opening).routeNativeElement?.textContent).toBe('form');
  });

  it('skips sign-in for a guest who is already signed in', async () => {
    finishRestoring({ id: '1', email: 'guest@example.com' });
    const harness = await RouterTestingHarness.create('/sign-in');
    expect(harness.routeNativeElement?.textContent).toBe('form');
  });

  it.each([
    null,
    '',
    'https://evil.test',
    '//evil.test',
    '/\\evil.test',
    '/flightless',
    '/sign-in',
  ])('never returns to %s', (url) => expect(safeReturnUrl(url)).toBe('/flight'));

  it('returns to a page inside the app', () => {
    expect(safeReturnUrl('/flight/review')).toBe('/flight/review');
  });
});
