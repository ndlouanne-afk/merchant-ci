import { spawn } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname);

const api = spawn('npx', ['tsx', 'src/cli/index.ts', 'serve'], {
  cwd: root,
  stdio: 'inherit',
  shell: true
});

const bot = spawn('npx', ['tsx', 'src/whatsapp-bot.ts'], {
  cwd: root,
  stdio: 'inherit',
  shell: true
});

const shutdown = () => {
  api.kill();
  bot.kill();
  process.exit();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);