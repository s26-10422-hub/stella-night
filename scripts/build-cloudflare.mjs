// Separate output metadata for the owner's Cloudflare site; source and BAZE stay unchanged.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const result = spawnSync('npm', ['run', 'build'], { stdio: 'inherit', shell: false });
if (result.status !== 0) process.exit(result.status ?? 1);
const file = 'dist/index.html';
const html = readFileSync(file, 'utf8').replaceAll('https://stella-night.baze.cloud', 'https://stella-night.s26-10422-hub.workers.dev');
writeFileSync(file, html);
