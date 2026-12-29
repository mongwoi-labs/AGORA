import { mkdir, cp, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const artifacts = path.join(root, 'artifacts');
await mkdir(artifacts, { recursive: true });

function zip(source, dest) {
  const result = spawnSync('zip', ['-r', dest, '.'], { cwd: source, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`zip failed for ${dest}`);
}

const sourceStage = path.join(artifacts, '.source-stage');
await rm(sourceStage, { recursive: true, force: true });
await mkdir(sourceStage, { recursive: true });
for (const entry of [
  'src',
  'public',
  'tests',
  'e2e',
  'docs',
  'scripts',
  'index.html',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
  'vite.config.ts',
  'vitest.config.ts',
  'playwright.config.ts',
  'eslint.config.js',
  'site.config.ts',
  'README.md',
  'LICENSE',
]) {
  await cp(path.join(root, entry), path.join(sourceStage, entry), { recursive: true });
}
zip(sourceStage, path.join(artifacts, 'agora-source.zip'));

const pagesStage = path.join(artifacts, '.pages-stage');
await rm(pagesStage, { recursive: true, force: true });
await mkdir(path.join(pagesStage, 'AGORA'), { recursive: true });
await cp(path.join(root, 'dist'), path.join(pagesStage, 'AGORA'), { recursive: true });
zip(pagesStage, path.join(artifacts, 'agora-github-pages.zip'));
await rm(sourceStage, { recursive: true, force: true });
await rm(pagesStage, { recursive: true, force: true });
console.log('Wrote artifacts/agora-source.zip and artifacts/agora-github-pages.zip');
