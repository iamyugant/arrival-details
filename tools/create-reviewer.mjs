/**
 * Creates a sign-in for someone reviewing the live app, with the email address already verified.
 * The Firebase console can add an account but can't verify one, and the function refuses to send
 * for an unverified address. Run it again to replace the password.
 *
 *   node tools/create-reviewer.mjs reviewer@your-domain.com
 */
import { spawnSync } from 'node:child_process';
import { randomBytes, scryptSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HASH = { N: 1024, r: 8, p: 16, length: 64 };

const email = process.argv[2]?.toLowerCase();
if (!email?.includes('@')) {
  console.error('Add an email address: node tools/create-reviewer.mjs reviewer@your-domain.com');
  process.exit(1);
}

const password = randomBytes(12).toString('base64url');
const salt = randomBytes(16);
const reviewer = {
  // The same ID every time, so running this again updates the account.
  localId: 'reviewer',
  email,
  emailVerified: true,
  passwordHash: scryptSync(password, salt, HASH.length, HASH).toString('base64'),
  salt: salt.toString('base64'),
};

const folder = mkdtempSync(join(tmpdir(), 'reviewer-'));
try {
  const file = join(folder, 'reviewer.json');
  writeFileSync(file, JSON.stringify({ users: [reviewer] }), { mode: 0o600 });
  const { status } = spawnSync(
    'npx',
    [
      'firebase',
      'auth:import',
      file,
      '--hash-algo=STANDARD_SCRYPT',
      `--mem-cost=${HASH.N}`,
      `--block-size=${HASH.r}`,
      `--parallelization=${HASH.p}`,
      `--dk-len=${HASH.length}`,
    ],
    { stdio: 'inherit', shell: process.platform === 'win32' },
  );
  if (status !== 0) process.exitCode = 1;
  else {
    console.log(`If it says "Imported successfully" above, the reviewer can sign in with:

  Email:    ${email}
  Password: ${password}

It isn't saved anywhere, so put it in your password manager now.`);
  }
} finally {
  rmSync(folder, { recursive: true });
}
