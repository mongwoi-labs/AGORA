import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { NtExecutable, NtExecutableResource } from 'resedit';
import { getRawHeader, extractFile } from '@electron/asar';

const dir = process.argv[2] || 'out/AGORA-win32-x64';
const asar = join(dir, 'resources', 'app.asar');
const exe = NtExecutable.from(readFileSync(join(dir, 'AGORA.exe')), { ignoreCert: true });
const record = NtExecutableResource.from(exe).entries.find((entry) => entry.type === 'INTEGRITY');
assert.ok(record);
const integrity = JSON.parse(Buffer.from(record.bin).toString('utf8'));
assert.deepEqual(integrity, [
  {
    file: 'resources\\app.asar',
    alg: 'SHA256',
    value: createHash('sha256').update(getRawHeader(asar).headerString).digest('hex'),
  },
]);
// Packager strips the private npm flag when preparing a production bundle.
const metadata = JSON.parse(readFileSync('app/package.json', 'utf8'));
delete metadata.private;
assert.deepEqual(JSON.parse(extractFile(asar, 'package.json').toString('utf8')), metadata);
for (const name of [
  'main.cjs',
  'shell.js',
  'shell.css',
  'services.json',
  'shell.html',
  'panel.cjs',
  'preload.cjs',
  'startup.cjs',
  'workspace.cjs',
  'web/index.html',
  'web/brand/symbol.svg',
  'web/precache.json',
]) {
  assert.deepEqual(extractFile(asar, name), readFileSync(join('app', name)));
}
console.log(
  'Passed Windows integrity record and packaged shell, bridge, startup and web entry checks.',
);
