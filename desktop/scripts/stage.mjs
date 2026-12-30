import { cpSync, readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
const src = resolve(process.argv[2] || '../dist');
const target = resolve('app/web');
if (src !== target) {
  assert(existsSync(join(src, 'index.html')) && existsSync(join(src, 'precache.json')));
  if (existsSync(target))
    throw Error('Stage in a clean desktop/app directory without an old web folder.');
  cpSync(src, target, { recursive: true });
}
const paths = JSON.parse(readFileSync(join(target, 'precache.json'), 'utf8'));
for (const path of paths) assert(statSync(join(target, path)).isFile());
for (const item of readdirSync(target, { recursive: true }))
  assert(!/\.gguf|node_modules|\.env|\.pem|\/secrets/i.test(item));
const wasm = readdirSync(join(target, 'assets')).filter((f) => f.endsWith('.wasm'));
assert.equal(wasm.length, 1);
const index = join(target, 'index.html');
const html = readFileSync(index, 'utf8');
assert(html.includes('src="/AGORA/assets/index-'));
// Prevent marketing links, icons and the PWA manifest from resolving outside this bundle.
writeFileSync(index, html.replace(/<link[^>]+rel="(canonical|manifest)"[^>]*>/gi, ''));
