/**
 * Runs inside the Firebase emulators. Starts a fake flight endpoint and creates two test accounts,
 * so nothing on a developer's machine reaches the real resort.
 *
 * The flight number picks the reply: ZZ422 is refused, ZZ500 fails, ZZ999 never answers.
 */
import { createServer } from 'node:http';

const PORT = 4010;
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const PROJECT = 'demo-arrival-details';
const PASSWORD = 'local-password';

let received = [];

const fakeEndpoint = createServer(async (request, response) => {
  const reply = (status, body) =>
    response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));

  if (request.method === 'GET') return reply(200, received);
  if (request.method === 'DELETE') return reply(200, (received = []));

  let text = '';
  for await (const chunk of request) text += chunk;
  const body = JSON.parse(text);
  received.push({ token: request.headers.token, candidate: request.headers.candidate, body });

  if (request.headers.token !== 'local-test-token') return reply(401, 'Unauthorized');
  if (body.flightNumber === 'ZZ422') return reply(422, false);
  if (body.flightNumber === 'ZZ500') return reply(500, null);
  if (body.flightNumber === 'ZZ999') return;
  await new Promise((resolve) => setTimeout(resolve, 400));
  reply(200, true);
});

await createAccount('guest@example.com', true);
await createAccount('unverified@example.com', false);
// Playwright starts once this port answers, so the accounts have to exist first.
fakeEndpoint.listen(PORT, '127.0.0.1');
console.log(`Ready. Sign in as guest@example.com with "${PASSWORD}".`);

async function createAccount(email, emailVerified) {
  const response = await fetch(`${AUTH}/projects/${PROJECT}/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ email, password: PASSWORD, emailVerified }),
  });
  if (!response.ok) throw new Error(`Could not create ${email}: ${await response.text()}`);
}
