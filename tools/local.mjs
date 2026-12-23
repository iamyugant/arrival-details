/** Installs, sets up and starts everything needed to try the app on this computer. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';

const APP = 'http://localhost:4200';
const [major, minor] = process.versions.node.split('.').map(Number);

if (major !== 24 || minor < 15) {
  console.error(`This needs Node 24.15 or a later 24, and you have ${process.versions.node}.`);
  console.error('Get Node 24 from https://nodejs.org/en/download, then run this again.');
  process.exit(1);
}

await run('install');
await run('--prefix', 'functions', 'install');
await run('run', 'setup');

const servers = [npm('run', 'backend'), npm('start')];
for (const server of servers) server.on('exit', stop);
process.on('SIGINT', stop);

// The fake endpoint answers last, once the test accounts exist.
await Promise.all([answers('http://127.0.0.1:4010'), answers(APP)]);
console.log(`
  Ready: ${APP}
  Email:    guest@example.com
  Password: local-password

  Press Ctrl+C to stop.
`);

function npm(...args) {
  return spawn('npm', args, { stdio: 'inherit', shell: process.platform === 'win32' });
}

async function run(...args) {
  const [code] = await once(npm(...args), 'exit');
  if (code !== 0) process.exit(code ?? 1);
}

async function answers(url) {
  while (!(await fetch(url).catch(() => null))) await wait(500);
}

function stop() {
  for (const server of servers) server.kill('SIGINT');
}
