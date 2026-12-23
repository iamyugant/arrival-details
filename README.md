# Arrival Details

Resort guests sign in and enter the flight they arrive on. The details go straight to the resort. No
staff check them first, so the app has to catch mistakes itself.

Built with Angular 22, Firebase Authentication, Firebase Hosting and one Cloud Function.

**Live app:** <https://arrival-details.web.app>

## How it works

```
Angular app ──ID token + details──▶ Cloud Function ──token + candidate──▶ Flight endpoint
     │                                    │
Firebase Auth                       Secret Manager
```

1. The guest signs in with Google or an email and password.
2. The form checks the details and reads them back in plain words.
3. The Cloud Function checks the sign-in and every field again, then adds the endpoint's token.
4. The guest sees "You're all done" only if the endpoint answers `200` with exactly `true`.

## Run it

You need Node 24.15 or later. Running it locally never contacts a real Firebase project or the real endpoint.

```bash
npm run local
```

This installs everything, then starts the Firebase emulators, a fake flight endpoint and the app at
<http://localhost:4200>. Sign in as `guest@example.com` with `local-password`. The flight number picks the endpoint's reply:
`ZZ422` is refused, `ZZ500` fails, `ZZ999` never answers, and anything else succeeds.

| Command        | What it checks                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm test`     | Rules, guards and the function                                                                                                       |
| `npm run e2e`  | The app in a browser from sign-in to sent, with failures and an accessibility scan. Run `npx playwright install chromium` once first |
| `npm run lint` | Angular, TypeScript and template accessibility rules                                                                                 |

GitHub runs all of these on every push. They use the emulators and the fake endpoint, so they need no
secrets.

## Where to look

| File                                                                         | What it does                                             |
| ---------------------------------------------------------------------------- | -------------------------------------------------------- |
| [`shared/flight-info.ts`](shared/flight-info.ts)                             | Every validation rule, used by the form and function     |
| [`functions/src/submit-flight-info.ts`](functions/src/submit-flight-info.ts) | The checks that protect the endpoint                     |
| [`src/app/flight/review/review.ts`](src/app/flight/review/review.ts)         | Sends once, and tells the guest if the result is unknown |
| [`src/app/ui/motion.ts`](src/app/ui/motion.ts)                               | The shake and count, and how they respect reduced motion |
| [`src/app/auth/auth-guard.ts`](src/app/auth/auth-guard.ts)                   | Sign-in flow, with no flash of the wrong page            |

## Decisions

### Sending the details

There is one Cloud Function, even though the app has a single form. A route guard only hides a page,
and anything in the browser can be read or changed. The function enforces sign-in, validates the
details again and keeps the endpoint's token private.

Each guest can call the function 60 times an hour, so one account can't flood the resort. The count is
kept in memory, which is approximate but needs no database.

Validation is strict because the endpoint's isn't. In testing it answered `true` to an empty body, an
invalid date and a guest count sent as text, so a `true` reply doesn't prove the details were good.

The app never retries by itself. After a timeout nobody knows if the details arrived, so it says so and
lets the guest decide.

Dates stay as `YYYY-MM-DD` text from the picker to the endpoint. `new Date('2027-01-15')` is still
January 14 in the Americas, so converting a date could change the day.

### Angular and Firebase

The form uses Reactive Forms. Signal Forms are stable in Angular 22 and would suit a new product, but
more Angular developers can review and maintain Reactive Forms today.

The app calls the Firebase SDK directly instead of going through AngularFire, because it uses only two
Firebase features and each is behind a small service.

The Firebase config is safe to keep in the repo. It identifies the project and is
[not a secret](https://firebase.google.com/docs/projects/api-keys). The endpoint's token is a secret, and
it is stored only in Secret Manager.

### The form

A mistake shows when the guest leaves the field. Skipped fields show nothing until the guest tries to
continue.

The form's button is never disabled, because a disabled button can't say what is wrong. The line above it lists
what is still needed.

The date, time, airline suggestions and comments section are plain HTML, so guests get the pickers they
already know from their phone. "Back" uses the browser's history, the same as a swipe or the back button.

### Spacing and size

Spaces are 8 px inside a group, 16 px inside a card and 24 px between groups, set once in
[`src/styles.css`](src/styles.css). Everything on a page starts on the same line, and a wide screen pairs
short fields side by side to save scrolling. Buttons and boxes are
at least 48 px tall with 8 px around them, which a browser test checks.

To keep the download small, photos are AVIF, cropped for phone and desktop, and the second one is only
fetched on the page before it is needed. Validation uses `zod/mini`, and later pages download once the
first is ready.

### Animation

Each animation follows something the guest did or explains a wait, except the suitcase on the error page,
which loops and has a pause button. Nearly all use only `transform`, `opacity` or a colour. With reduced
motion on, only a short fade remains.

| Where              | What moves                                         | Why                                                         |
| ------------------ | -------------------------------------------------- | ----------------------------------------------------------- |
| Every button       | Gives slightly when pressed                        | Confirms the tap straight away                              |
| First load         | The page's outline pulses                          | Shows something is coming while the app downloads           |
| Photos             | Fade in over a matching colour                     | Stops the page jumping when they arrive                     |
| Sign in, Send      | A spinner in the button, next to words             | Shows the tap worked and the answer is on its way           |
| Wrong password     | Both fields shake, then the password is selected   | Shows the sign-in failed, without saying which one is wrong |
| Unfinished form    | Only the fields with a problem shake               | Shows which fields still need fixing                        |
| Completed field    | A tick draws itself, and the progress bar grows    | Confirms each answer and shows how much is left             |
| Airline            | The field lights up when it is filled in for them  | Points out a change the guest didn't make                   |
| Number of guests   | The number moves up or down, or shakes at a limit  | Shows which way it went, or that it can't go further        |
| Review to done     | The checked ticket moves across and gets its stamp | Shows that these are the details that were sent             |
| Comments           | The section grows out of the line that opens it    | Shows where the new field came from                         |
| Copy these details | The copy icon blurs into a tick                    | Confirms it on the button itself                            |
| Error page         | A suitcase goes round a baggage belt               | Lightens a page nobody meant to visit                       |

A failed send doesn't shake anything, because it isn't the guest's mistake.

### Photos

Both photos are cropped from Unsplash, under its [license](https://unsplash.com/license), and stand
in for the resort's own. The [van](https://unsplash.com/photos/white-van-at-airport-terminal-XDw-MK_Kp6Q)
at the terminal is by Yazid N, and the
[palm walk](https://unsplash.com/photos/a-blue-car-parked-on-the-side-of-a-road-next-to-palm-trees-DnYcKOF5fkQ)
is by Luke Witter. Neither shows a company name or a number plate you can read.

## Assumptions

- The endpoint has no reference number, so it can't tell an update from a second flight. The app says
  which one the guest is sending, but the resort only sees another submission. The same details sent
  twice, such as after a timeout, are assumed to be harmless.
- Groups are up to 20 people and flights are at most a year away. Both are in `LIMITS`.
- The resort's time zone is unknown. The form and the function refuse an arrival once its date and time
  have passed in every time zone. That never turns away a guest who can still land, such as one flying
  from Tokyo to Honolulu, but an arrival a few hours ago can get through.
- What a guest types is kept in that browser tab until they sign out or close it.
- Anyone with a verified email address or a Google account can sign in and send details, because the app
  has no guest list to check against.

## What I'd do next

- **Look up the flight.** A flight data service could fill in the airline and landing time from the flight
  number and date, so guests type less and the resort hears about delays.
- **Match guests to their booking.** Asking for a booking number would mean only expected guests can send
  details, which the app can't check today.
- **Email a confirmation.** Guests would have a record of what they sent, with a link to change it.

## Deploy

```bash
npx firebase login
npx firebase functions:secrets:set FLIGHT_API_TOKEN
npm run build
npx firebase deploy
node tools/create-reviewer.mjs reviewer@your-domain.com
```

The last line makes a sign-in for a reviewer, with the email address already verified, because the
function refuses to send for an unverified one. Its password is shown once and stored nowhere.

Cloud Functions needs the Blaze plan. The project ID appears in `.firebaserc`, `firebase.json` and
`src/environments/environment.ts`.
