// Bundle the real library as one local file. Never load scripts, fonts or data over a network.
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const result = await build({
  configFile: false,
  publicDir: false,
  plugins: [react()],
  build: {
    target: 'es2022',
    write: false,
    cssCodeSplit: false,
    minify: true,
    cssMinify: true,
    rolldownOptions: {
      input: resolve('src/portable.tsx'),
      output: { format: 'iife', codeSplitting: false },
    },
  },
});
const chunks = result.output.filter((f) => f.type === 'chunk');
assert.equal(chunks.length, 1);
const code = chunks[0].code.replace(/<\/script/gi, '<\\/script');
const hash = createHash('sha256').update(code).digest('base64');
const styles = result.output
  .filter((f) => f.fileName.endsWith('.css'))
  .map((f) => f.source)
  .join('\n');
assert(styles.includes('catalog-list'));
const face = (family, weight, file) =>
  '@font-face{font-family:' +
  family +
  ';font-weight:' +
  weight +
  ';font-display:swap;src:url(data:font/woff2;base64,' +
  readFileSync('public/fonts/' + file + '.woff2').toString('base64') +
  ') format("woff2")}';
const fonts =
  face('Manrope', '200 800', 'manrope-latin-wght-normal') +
  face('AgoraSerif', '400', 'dm-serif-display-latin-400-normal');
const licenses = [
  'THIRD-PARTY.txt',
  'fonts/dm-serif-display-LICENSE.txt',
  'fonts/manrope-LICENSE.txt',
]
  .map((file) => readFileSync('public/' + file, 'utf8'))
  .join('\n')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;');
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'">
<title>AGORA · Prompt library</title><style>${fonts}${styles}</style></head>
<body><div id="root"></div><noscript>Open in a browser with JavaScript enabled to use the offline library.</noscript><template id="licenses">${licenses}</template><script>${code}</script></body></html>`;
mkdirSync('artifacts', { recursive: true });
writeFileSync('artifacts/AGORA-Prompt-Library.html', page);
