import { spawn } from 'node:child_process';
import path from 'node:path';

const root = process.cwd();
const api = spawn(process.execPath, [path.join(root, 'server', 'index.mjs')], {
  cwd: root,
  stdio: 'inherit',
});

const vite = spawn(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')], {
  cwd: root,
  stdio: 'inherit',
});

function shutdown() {
  api.kill();
  vite.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
api.on('exit', (code) => {
  if (code !== null && code !== 0) {
    vite.kill();
    process.exit(code);
  }
});
vite.on('exit', (code) => {
  api.kill();
  process.exit(code ?? 0);
});
