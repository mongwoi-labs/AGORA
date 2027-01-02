import { packager } from '@electron/packager';
import { flipFuses, FuseVersion, FuseV1Options as Fuse, getCurrentFuseWire } from '@electron/fuses';
import { resolve, join } from 'node:path';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const [platform = 'win32', arch = 'x64'] = process.argv.slice(2);
const version = '45.8.3';
const expected = {
  'win32-x64': 'ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600',
  'darwin-arm64': '84f1ec67f762bcdefc201c230cbbf289259e9e095ff7327094f6a3c9776a9cb2',
  'darwin-x64': 'f95e531c5e2c6ecc4f867b9b8f3e5d636115e4f4cd55b34acc74ff43e6119a5b',
};
const target = platform + '-' + arch;
assert(Object.hasOwn(expected, target));
const electronZipDir = process.env.ELECTRON_ZIPS;
if (electronZipDir) {
  const zip = join(electronZipDir, 'electron-v' + version + '-' + target + '.zip');
  assert.equal(createHash('sha256').update(readFileSync(zip)).digest('hex'), expected[target]);
}
const [dir] = await packager({
  dir: resolve('app'),
  name: 'AGORA',
  out: resolve('out'),
  platform,
  arch,
  asar: true,
  prune: false,
  overwrite: true,
  electronVersion: version,
  electronZipDir,
  appBundleId: 'me.mongwoilabs.agora',
  appVersion: '2.6.0',
  buildVersion: '2.6.0.0',
  appCopyright: 'Copyright © 2026 Mongwoi Labs',
  appCategoryType: 'public.app-category.productivity',
  darwinDarkModeSupport: true,
  icon: resolve('artwork/agora' + (platform === 'win32' ? '.ico' : '.icns')),
  win32metadata: {
    CompanyName: 'Mongwoi Labs',
    ProductName: 'AGORA',
    FileDescription: 'AGORA Desktop',
  },
});
const binary = join(dir, platform === 'darwin' ? 'AGORA.app' : 'AGORA.exe');
const settings = {
  [Fuse.RunAsNode]: false,
  [Fuse.EnableNodeOptionsEnvironmentVariable]: false,
  [Fuse.EnableNodeCliInspectArguments]: false,
  [Fuse.EnableEmbeddedAsarIntegrityValidation]: true,
  [Fuse.OnlyLoadAppFromAsar]: true,
  [Fuse.GrantFileProtocolExtraPrivileges]: false,
};
await flipFuses(binary, {
  version: FuseVersion.V1,
  ...settings,
  resetAdHocDarwinSignature: false,
});
const wire = await getCurrentFuseWire(binary);
for (const [key, v] of Object.entries(settings)) assert.equal(wire[key], v ? 49 : 48);
console.log('Packaged and checked ' + binary);
