import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const packages = JSON.parse(readFileSync('package-lock.json', 'utf8')).packages;
const read = (path) => readFileSync(path, 'utf8');
const lines = [read('LICENSE'), read('THIRD_PARTY_NOTICES.md')];
for (const [dir, meta] of Object.entries(packages)) {
  if (!dir || meta.dev) continue;
  const files = readdirSync(dir).filter((f) => /^(licen[cs]e|notice)(\.txt|\.md)?$/i.test(f));
  lines.push(
    dir + ' ' + meta.version + ' ' + meta.license,
    ...files.map((f) => read(dir + '/' + f)),
  );
  if (!files.length) console.warn('Check notices for ' + dir);
}
writeFileSync('public/THIRD-PARTY.txt', lines.join('\n\n'));
