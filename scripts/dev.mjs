// بيشغّل الباك إند (4000) والفرونت (5173) مع بعض في نفس التيرمينال.
import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const procs = [
  ['api', ['--prefix', 'backend', 'run', 'dev']],
  ['web', ['--prefix', 'frontend', 'run', 'dev']],
].map(([name, args]) => {
  const p = spawn(npm, args, { stdio: ['inherit', 'pipe', 'pipe'], shell: process.platform === 'win32' });
  const tag = (chunk) => chunk.toString().split('\n').filter(Boolean).map((l) => `[${name}] ${l}`).join('\n') + '\n';
  p.stdout.on('data', (c) => process.stdout.write(tag(c)));
  p.stderr.on('data', (c) => process.stderr.write(tag(c)));
  p.on('exit', (code) => { console.log(`[${name}] exited (${code})`); procs.forEach((x) => x.kill()); process.exit(code ?? 0); });
  return p;
});
process.on('SIGINT', () => { procs.forEach((x) => x.kill()); process.exit(0); });
