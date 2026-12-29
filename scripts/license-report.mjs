import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const lock = JSON.parse(await readFile(path.join(root, 'package-lock.json'), 'utf8'));
const rows = [];

for (const [name, meta] of Object.entries(lock.packages ?? {})) {
  if (!name) continue;
  const license = meta.license ?? 'UNKNOWN';
  rows.push({ name: name.replace(/^node_modules\//, ''), version: meta.version ?? '', license });
}

const incompatible = rows.filter((row) => {
  const value = String(row.license).toUpperCase();
  return value.includes('GPL') && !value.includes('LGPL') ? true : false;
});

await mkdir(path.join(root, 'docs/reports'), { recursive: true });
const markdown = [
  '# Dependency and license report',
  '',
  `Generated: ${new Date().toISOString()}`,
  '',
  '| Package | Version | License |',
  '| --- | --- | --- |',
  ...rows
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((row) => `| ${row.name} | ${row.version} | ${row.license} |`),
  '',
  incompatible.length
    ? `Potential GPL-family packages: ${incompatible.map((r) => r.name).join(', ')}`
    : 'No GPL-family licenses were detected in the lockfile metadata. Review THIRD_PARTY_NOTICES before release.',
  '',
].join('\n');

await writeFile(path.join(root, 'docs/reports/DEPENDENCY_LICENSE_REPORT.md'), markdown);
console.log(`Wrote ${rows.length} packages.`);
