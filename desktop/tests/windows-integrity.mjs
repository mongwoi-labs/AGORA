import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { Data, NtExecutable, NtExecutableResource } from 'resedit';
import { getRawHeader, extractFile } from '@electron/asar';

const dir = process.argv[2] || 'out/AGORA-win32-x64';
const asar = join(dir, 'resources', 'app.asar');
const exe = NtExecutable.from(readFileSync(join(dir, 'AGORA.exe')), { ignoreCert: true });
const resources = NtExecutableResource.from(exe).entries;
const logo = Data.IconFile.from(readFileSync('artwork/agora.ico')).icons.find(
  (icon) => icon.data.width === 256,
);
assert(
  logo &&
    resources.some(
      (entry) => entry.type === 3 && Buffer.from(entry.bin).equals(Buffer.from(logo.data.bin)),
    ),
  'Missing AGORA icon in Windows executable',
);
const record = resources.find((entry) => entry.type === 'INTEGRITY');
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
  'chat.cjs',
  'chat-preload.cjs',
  'web/api-chat/index.html',
  'web/api-chat/chat.js',
  'web/api-chat/chat.css',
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
