// Builds the app and deploys it to Cloudflare Workers (static assets).
// VITE_PUBLIC_URL is cleared so the QR code uses the live origin, not a LAN address from .env.local.
import { spawnSync } from 'node:child_process';

const env = { ...process.env, VITE_PUBLIC_URL: '' };
const run = (args) => {
  const r = spawnSync('npx', args, { stdio: 'inherit', env, shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
run(['vite', 'build']);
run(['wrangler', 'deploy']);
