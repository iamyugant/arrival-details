import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

const FAKE_API = 'http://127.0.0.1:4010';
const arrival = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

test.beforeEach(async ({ request }) => {
  await request.delete(FAKE_API);
});

test('a guest signs in, sends a flight and knows they are done', async ({ page, request }) => {
  await signIn(page);
  await fillFlight(page, 'ba 2490');
  await expect(page.getByLabel('Airline')).toHaveValue('British Airways');
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Check my details' }).click();
  await expect(page.getByRole('heading', { name: 'Is this right?' })).toBeFocused();
  await expect(page.getByText('BA 2490')).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Send to the resort' }).dblclick();
  await expect(page.getByRole('heading', { name: 'You’re all done' })).toBeFocused();
  await expect(page.locator('app-photo.arrived .shown')).toHaveCount(2);
  await expectAccessible(page);

  const received = await (await request.get(FAKE_API)).json();
  expect(received).toEqual([
    {
      token: 'local-test-token',
      candidate: 'Yugant Nagralawala',
      body: {
        flightNumber: 'BA2490',
        airline: 'British Airways',
        arrivalDate: arrival,
        arrivalTime: '14:35',
        numOfGuests: 2,
      },
    },
  ]);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'You’re all done' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Send to the resort' })).toBeHidden();
});

test('signed-out visitors are asked to sign in, then returned to the form', async ({ page }) => {
  await page.goto('/flight/done');
  await expect(page).toHaveURL(/\/sign-in\?next=/);
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByLabel('Email')).toBeFocused();
  await expect(page.getByText('Enter your password')).toBeVisible();

  await page.getByLabel('Email').fill('guest@example.com');
  await page.getByLabel('Password').fill('wrong');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('don’t match');
  await expect(page.getByLabel('Password')).toBeFocused();
  await expectAccessible(page);

  // The wrong password is selected, so typing replaces it.
  await page.keyboard.type('local-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/flight$/);
});

test('an empty form explains every problem and focuses the first', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Check my details' }).click();

  await expect(page.getByLabel('Flight number')).toBeFocused();
  await expect(page.locator('app-field .error')).toHaveCount(5);
  await expectAccessible(page);

  await page.getByLabel('Flight number').fill('DL 1');
  await expect(page.locator('app-field .error')).toHaveCount(3);
});

test('a mistake shows on leaving the field, not while typing or when skipping it', async ({
  page,
}) => {
  await signIn(page);
  const errors = page.locator('app-field .error');
  await page.getByLabel('Flight number').pressSequentially('2490');
  await expect(errors).toHaveCount(0);

  await page.getByLabel('Flight number').press('Tab');
  await expect(errors).toHaveCount(1);
  await expect(page.getByLabel('Flight number')).toHaveAttribute('aria-invalid', 'true');
  await expectAccessible(page);

  await page.getByLabel('Airline').press('Tab');
  await expect(errors).toHaveCount(1);
  await page.getByLabel('Flight number').fill('BA 2490');
  await expect(errors).toHaveCount(0);
});

test('details survive a reload, and "Change" goes to the right field', async ({ page }) => {
  await signIn(page);
  await fillFlight(page, 'DL 104');
  await page.reload();
  await expect(page.getByLabel('Flight number')).toHaveValue('DL 104');

  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.getByRole('link', { name: 'Change local time' }).click();
  await expect(page.getByLabel('Arrival time')).toBeFocused();
  await expect(page.getByLabel('Arrival time')).toHaveValue('14:35');
});

for (const [flight, message] of [
  ['ZZ 422', 'didn’t accept these details'],
  ['ZZ 500', 'couldn’t confirm'],
  ['ZZ 999', 'don’t know if your details reached the resort'],
]) {
  test(`${flight} is never reported as a success`, async ({ page }) => {
    await signIn(page);
    await fillFlight(page, flight, 'Test Air');
    await page.getByRole('button', { name: 'Check my details' }).click();
    await page.getByRole('button', { name: 'Send to the resort' }).click();

    await expect(page.getByRole('alert')).toContainText(message, { timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(page.getByText('Test Air')).toBeVisible();
    await expect(page.locator('app-photo.arrived')).toHaveCount(0);
    await expectAccessible(page);
  });
}

test('pressing a button still works when leaving the field shows an error', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Email').fill('guest@');
  const button = await page.getByRole('button', { name: 'Sign in', exact: true }).boundingBox();
  await page.mouse.move(button!.x + 60, button!.y + 6);
  await page.mouse.down();
  // Long enough for an error to appear and push the button away.
  await page.waitForTimeout(100);
  await page.mouse.up();
  await expect(page.getByText('Enter your password')).toBeVisible();
});

test('a failed send leaves the button where it was, with the message on screen', async ({
  page,
}) => {
  await signIn(page);
  await fillFlight(page, 'ZZ 500', 'Test Air');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.getByRole('alert')).toBeInViewport({ ratio: 1 });
  const button = await page.getByRole('button', { name: 'Try again' }).boundingBox();
  const message = await page.getByRole('alert').boundingBox();
  expect(message!.y).toBeGreaterThan(button!.y);
});

test('losing the connection keeps the details', async ({ page, context }) => {
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await expect(page.getByRole('button', { name: 'Send to the resort' })).toBeVisible();

  await context.setOffline(true);
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.getByRole('alert')).toContainText('offline');

  await context.setOffline(false);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'You’re all done' })).toBeVisible();
});

test('an expired sign-in keeps the details and returns to the same step', async ({ page }) => {
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.route('**/sendFlightInfo', (route) =>
    route.fulfill({ status: 401, json: { error: { status: 'UNAUTHENTICATED', message: '' } } }),
  );
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.getByText('Please sign in again')).toBeVisible();

  await page.unroute('**/sendFlightInfo');
  await enterPassword(page);
  await expect(page.getByRole('heading', { name: 'Is this right?' })).toBeVisible();
  await expect(page.getByText('AA 100')).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('Flight number')).toHaveValue('AA 100');
});

test('signing out clears the details for the next person', async ({ page }) => {
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await enterPassword(page);
  await expect(page.getByLabel('Flight number')).toHaveValue('');
});

test('signing out in one tab clears the details in the others', async ({ page, context }) => {
  await signIn(page);
  await fillFlight(page, 'AA 100');
  const other = await context.newPage();
  await other.goto('/flight');
  await other.getByRole('button', { name: 'Sign out' }).click();

  await expect(page).toHaveURL(/\/sign-in$/);
  expect(await page.evaluate(() => sessionStorage.getItem('trip'))).toBeNull();
});

test('a guest who sends too often is told to wait', async ({ page }) => {
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.route('**/sendFlightInfo', (route) =>
    route.fulfill({ status: 429, json: { error: { status: 'RESOURCE_EXHAUSTED', message: '' } } }),
  );
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.getByRole('alert')).toContainText('Wait an hour');
});

test('the function refuses callers who skip the app', async ({ request }) => {
  const url = 'http://127.0.0.1:5001/demo-arrival-details/us-central1/sendFlightInfo';
  const response = await request.post(url, { data: { data: {} } });
  expect(response.status()).toBe(401);
  expect(await (await request.get(FAKE_API)).json()).toEqual([]);
});

test('an unverified account cannot send', async ({ page }) => {
  await signIn(page, 'unverified@example.com');
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.getByRole('alert')).toContainText('isn’t verified');
});

test('only a fade remains for a guest who prefers reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await enterPassword(page, 'guest@example.com', 'wrong');
  await expect(page.getByRole('alert')).toBeVisible();
  expect(await movingAnimations(page)).toEqual([]);
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.getByText('Sending your details')).toBeVisible();
  expect(await movingAnimations(page)).toEqual([]);
  await expect(page.getByRole('heading', { name: 'You’re all done' })).toBeVisible();
  expect(await movingAnimations(page)).toEqual([]);
});

test('the sticky progress bar never covers the focused field', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Check my details' }).click();
  for (const label of ['Flight number', 'Airline', 'Arrival date', 'Number of guests']) {
    await page.getByLabel(label, { exact: true }).focus();
    const field = await page.getByLabel(label, { exact: true }).boundingBox();
    const bar = await page.locator('.so-far').boundingBox();
    const overlaps = field!.y < bar!.y + bar!.height && bar!.y < field!.y + field!.height;
    expect(overlaps, label).toBe(false);
  }
});

test('the page never scrolls sideways, even while sending', async ({ page }) => {
  const sidewaysScroll = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  await signIn(page);
  await fillFlight(page, 'ZZ 999', 'Test Air');
  await expect(page.getByText('Ready to check')).toBeVisible();
  expect(await sidewaysScroll()).toBeLessThanOrEqual(0);

  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.getByText('Still working')).toBeVisible({ timeout: 8_000 });
  expect(await sidewaysScroll()).toBeLessThanOrEqual(0);
});

test('a wide screen pairs the short fields, and an error keeps them level', async ({ page }) => {
  const box = async (label: string) => (await page.getByLabel(label).boundingBox())!;
  const expectLevel = async () => {
    await animationsToEnd(page);
    expect((await box('Airline')).y).toBe((await box('Flight number')).y);
    expect((await box('Arrival time')).y).toBe((await box('Arrival date')).y);
  };
  await page.setViewportSize({ width: 1280, height: 720 });
  await signIn(page);
  await expectLevel();
  await page.getByLabel('Flight number').fill('2490');
  await page.getByLabel('Flight number').blur();
  await expect(page.locator('app-field .error')).toHaveCount(1);
  await expectLevel();

  await page.setViewportSize({ width: 390, height: 844 });
  expect((await box('Airline')).y).toBeGreaterThan((await box('Flight number')).y);
  expect((await box('Arrival time')).y).toBeGreaterThan((await box('Arrival date')).y);

  // Every field in a group is the same distance from the one above it.
  const gap = await page.evaluate(() => {
    const [date, time] = [
      ...document.querySelectorAll('[aria-labelledby="group-landing"] app-field'),
    ];
    return (
      time.getBoundingClientRect().top - date.querySelector('input')!.getBoundingClientRect().bottom
    );
  });
  expect(Math.round(gap)).toBe(24);
});

test('everything still fits a phone with text at twice the size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      document.documentElement.style.fontSize = '200%';
    });
  });
  const fits = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await fits();
  await page.getByRole('button', { name: 'Check my details' }).click();
  await expect(page.getByRole('heading', { name: 'Is this right?' })).toBeVisible();
  await fits();
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.getByRole('heading', { name: 'You’re all done' })).toBeVisible();
  await fits();
});

test('ticks stay still for answers that were already there', async ({ page }) => {
  const animatedTicks = page.locator('app-field.was-incomplete .tick');
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await expect(animatedTicks).toHaveCount(5);
  await page.reload();
  await expect(page.locator('app-field .tick')).toHaveCount(5);
  await expect(animatedTicks).toHaveCount(0);
});

test('everything to press is 48 px tall, with 8 px around it', async ({ page }) => {
  const tooSmallOrClose = () =>
    page.evaluate(() => {
      const targets = [
        ...document.querySelectorAll('button, .button, .control, .change a, summary'),
      ]
        .filter((element) => element.checkVisibility({ visibilityProperty: true }))
        .map((element) => ({ element, box: element.getBoundingClientRect() }));
      const gap = (a: DOMRect, b: DOMRect) =>
        Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom);
      // The eye sits in the password box, so those two are meant to touch.
      const isInside = (a: DOMRect, b: DOMRect) =>
        a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom;
      return targets
        .filter(
          ({ box }, index) =>
            box.height < 47.9 ||
            targets
              .slice(index + 1)
              .some((other) => gap(box, other.box) < 7.9 && !isInside(other.box, box)),
        )
        .map(({ element }) => element.outerHTML.slice(0, 80));
    });
  await page.goto('/');
  await expect(page.getByLabel('Email')).toBeVisible();
  expect(await tooSmallOrClose()).toEqual([]);
  await signIn(page);
  await page.getByText('Add a comment').click();
  await fillFlight(page, 'AA 100');
  await animationsToEnd(page);
  expect(await tooSmallOrClose()).toEqual([]);
  await page.getByRole('button', { name: 'Check my details' }).click();
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
  await animationsToEnd(page);
  expect(await tooSmallOrClose()).toEqual([]);
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.getByRole('button', { name: 'Update my flight' })).toBeVisible();
  await animationsToEnd(page);
  expect(await tooSmallOrClose()).toEqual([]);
});

test('Back does the same as the browser, and keeps the details', async ({ page }) => {
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('Flight number')).toHaveValue('AA 100');

  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Is this right?' })).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel('Flight number')).toHaveValue('AA 100');
});

test('a page can be used while it is still fading in', async ({ page }) => {
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  // A plain mouse click, because Playwright's own waits for the animation to finish.
  const back = await page.getByRole('button', { name: 'Back' }).boundingBox();
  await page.mouse.click(back!.x + 20, back!.y + 20);
  await expect(page.getByLabel('Flight number')).toHaveValue('AA 100');
});

test('the form says what is still needed, and comments open when wanted', async ({ page }) => {
  await signIn(page);
  await expect(page.getByText('Still needed: flight number, airline')).toBeVisible();
  await expect(page.getByLabel('Comments')).toBeHidden();
  await fillFlight(page, 'AA 100');
  await expect(page.getByText('Nothing is missing')).toBeVisible();

  await page.getByText('Add a comment').click();
  await page.getByLabel('Comments').fill('One car seat');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.getByRole('link', { name: 'Change comments' }).click();
  await expect(page.getByLabel('Comments')).toBeFocused();
});

test('the details can be copied once they are sent', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await page.getByRole('button', { name: 'Copy these details' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Flight: AA 100');
});

test('another flight starts empty and keeps the first, while an update replaces it', async ({
  page,
}) => {
  const send = async () => {
    await page.getByRole('button', { name: 'Check my details' }).click();
    await page.getByRole('button', { name: 'Send to the resort' }).click();
    await expect(page.getByRole('heading', { name: 'You’re all done' })).toBeVisible();
  };
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await send();

  await page.getByRole('button', { name: 'Add another flight' }).click();
  await expect(page.getByRole('heading', { name: 'Add another flight' })).toBeFocused();
  await expect(page.getByText('already sent the details for AA 100')).toBeVisible();
  await expect(page.getByLabel('Flight number')).toHaveValue('');
  await fillFlight(page, 'DL 104');
  await send();
  const alsoSent = page.locator('section', { hasText: 'Also sent' }).getByRole('listitem');
  await expect(alsoSent).toHaveText([/^AA 100, /]);
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Update my flight' }).click();
  await expect(page.getByRole('heading', { name: 'Update your flight' })).toBeVisible();
  await expect(page.getByLabel('Flight number')).toHaveValue('DL104');
  await page.getByLabel('Flight number').fill('DL 105');
  await send();
  await expect(page.getByText('DL 105')).toBeVisible();
  await expect(alsoSent).toHaveText([/^AA 100, /]);
});

test('the steps show where the guest is', async ({ page }) => {
  const current = page.locator('[aria-current="step"]');
  await page.goto('/');
  await expect(current).toContainText('Sign in');
  await signIn(page);
  await expect(current).toContainText('Flight details');
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await expect(current).toContainText('Check');
  await page.getByRole('button', { name: 'Send to the resort' }).click();
  await expect(page.locator('app-steps .done')).toHaveCount(4);
  await page.goto('/nowhere');
  await expect(page.getByRole('heading', { name: 'We can’t find that page' })).toBeVisible();
  await expect(page.locator('app-steps')).toHaveCount(0);
});

test('an arrival in the past is refused', async ({ page }) => {
  // The last place in the world to reach each hour is 12 hours behind UTC.
  const dayThere = (daysAgo: number) =>
    new Date(Date.now() - (12 + 24 * daysAgo) * 3_600_000).toISOString().slice(0, 10);
  await signIn(page);
  await page.getByLabel('Arrival date').fill(dayThere(1));
  await page.getByLabel('Arrival date').blur();
  await expect(page.getByText('Arrival date must be today or later')).toBeVisible();

  const passed = page.getByText('That time has passed');
  await page.getByLabel('Arrival time').fill('00:00');
  await page.getByLabel('Arrival date').fill(dayThere(0));
  await expect(passed).toBeVisible();
  await page.reload();
  await expect(page.getByText('Still needed: flight number, airline, arrival time')).toBeVisible();

  await page.getByLabel('Arrival time').fill('23:59');
  await expect(page.getByText('Still needed: flight number, airline, number')).toBeVisible();
  await expect(passed).toHaveCount(0);
});

test('comments are counted', async ({ page }) => {
  await signIn(page);
  await page.getByText('Add a comment').click();
  await expect(page.getByText('0 of 500 characters')).toBeVisible();
  await page.getByLabel('Comments').fill('Two suitcases');
  await expect(page.getByText('13 of 500 characters')).toBeVisible();

  await page.getByLabel('Comments').fill(` ${'x'.repeat(500)} `);
  await expect(page.getByText('500 of 500 characters')).toBeVisible();
  await page.getByLabel('Comments').fill('x'.repeat(501));
  await expect(page.getByText('1 character too many')).toBeAttached();
});

test('the photo leaves room for the page on a phone held sideways', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'When do you land?' })).toBeInViewport();
});

test('the password stays hidden until the guest asks to see it', async ({ page }) => {
  await page.goto('/');
  const password = page.getByLabel('Password');
  await password.fill('wrong');
  await expect(password).toHaveAttribute('type', 'password');

  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await expect(password).toBeFocused();
  await expect(password).toHaveValue('wrong');

  await page.getByRole('button', { name: 'Hide password' }).press('Enter');
  await expect(password).toHaveAttribute('type', 'password');

  await page.getByRole('button', { name: 'Show password' }).click();
  await page.getByLabel('Email').fill('guest@example.com');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await expect(page.getByRole('alert')).toBeVisible();
});

test('a wrong password shakes both fields, every time', async ({ page }) => {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    const shaken: string[] = [];
    Object.assign(window, { shaken });
    Element.prototype.animate = function (...args) {
      shaken.push(this.getAttribute('formControlName') ?? this.tagName);
      return animate.apply(this, args);
    };
  });
  const shaken = () => page.evaluate(() => (window as unknown as { shaken: string[] }).shaken);
  await page.goto('/');
  await enterPassword(page, 'guest@example.com', 'wrong');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect.poll(shaken).toEqual(['email', 'password']);

  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect.poll(shaken).toHaveLength(4);
});

test('an unknown address gets a helpful page with a way back', async ({ page }) => {
  await page.goto('/flihgt');
  await expect(page.getByRole('heading', { name: 'We can’t find that page' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause animation' }).click();
  const running = () =>
    page.evaluate(
      () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
    );
  await expect.poll(running).toBe(0);
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Go to my flight' }).click();
  await expect(page).toHaveURL(/\/sign-in/);
});

test('a page that fails to download can be tried again', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Email')).toBeVisible();
  // Wherever the build put it, the review page is the script with its heading in it.
  await page.route(/:4200.*\.js/, async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes('Is this right?')) await route.abort();
    else await route.fulfill({ response });
  });
  await signIn(page);
  await fillFlight(page, 'AA 100');
  await page.getByRole('button', { name: 'Check my details' }).click();
  await expect(page.getByRole('heading', { name: 'That page didn’t load' })).toBeVisible();

  await page.unroute(/:4200.*\.js/);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByLabel('Flight number')).toHaveValue('AA 100');
});

function movingAnimations(page: Page) {
  return page.evaluate(() =>
    document
      .getAnimations()
      .map((animation) => (animation as CSSAnimation).animationName)
      .filter((name) => name !== 'fade'),
  );
}

async function signIn(page: Page, email?: string) {
  await page.goto('/');
  await enterPassword(page, email);
  await expect(page.getByRole('heading', { name: 'Your arrival flight' })).toBeVisible();
}

async function enterPassword(page: Page, email = 'guest@example.com', password = 'local-password') {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

async function fillFlight(page: Page, flightNumber: string, airline?: string) {
  await page.getByLabel('Flight number').fill(flightNumber);
  if (airline) await page.getByLabel('Airline').fill(airline);
  await page.getByLabel('Arrival date').fill(arrival);
  await page.getByLabel('Arrival time').fill('14:35');
  await page.getByRole('button', { name: 'One guest more' }).click({ clickCount: 2 });
}

async function expectAccessible(page: Page) {
  await animationsToEnd(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target)}`)).toEqual([]);
}

/** Entrance animations would otherwise change the measured contrast and positions. */
async function animationsToEnd(page: Page) {
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(({ effect }) => effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished),
    ),
  );
}
