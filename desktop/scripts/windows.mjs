import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
const dir = 'out/AGORA-win32-x64';
const files = [],
  folders = [];
for (const name of readdirSync(dir, { recursive: true })) {
  if (!/^[a-zA-Z0-9_+. \/\\-]+$/.test(name)) throw Error('Unexpected build asset path');
  const winPath = name.split('/').join('\\');
  const directory = statSync(join(dir, name)).isDirectory();
  if (directory) folders.push(winPath);
  else files.push(winPath);
}
const directives = [
  ...files.map((x) => 'Delete "$INSTDIR\\' + x + '"'),
  ...folders.sort((a, b) => b.length - a.length).map((x) => 'RMDir "$INSTDIR\\' + x + '"'),
];
writeFileSync('scripts/uninstall.nsh', directives.join('\n') + '\n');
execFileSync(process.env.MAKENSIS || 'makensis', ['-V3', 'scripts/windows.nsi'], {
  stdio: 'inherit',
});
