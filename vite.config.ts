import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { SITE, appBase, pagesEnabled } from './site.config.ts';

function siteUrlPlugin(): Plugin {
  return {
    name: 'agora-site-urls',
    transformIndexHtml: {
      order: 'pre',
      handler(_html, context) {
        if (
          context.path.endsWith('/prompt-library/index.html') ||
          context.path.endsWith('/prompt-library/')
        ) {
          return readFileSync(
            resolve(import.meta.dirname, 'src/features/handbook/entry.html'),
            'utf8',
          ).replaceAll('%SITE_URL%', SITE.siteUrl);
        }
        const html = readFileSync(resolve(import.meta.dirname, 'index.source.html'), 'utf8');
        return html
          .replace(
            '<!--AGORA_ENTRY-->',
            readFileSync(resolve(import.meta.dirname, 'src/features/landing/entry.html'), 'utf8'),
          )
          .replace('src="./favicon.svg"', 'src="/favicon.svg"')
          .replaceAll('%SITE_URL%', SITE.siteUrl);
      },
    },
    closeBundle() {
      if (!pagesEnabled()) return;
      const dist = resolve(import.meta.dirname, 'dist');
      writeFileSync(
        resolve(dist, 'robots.txt'),
        `User-agent: *\nAllow: /\n\nSitemap: ${SITE.siteUrl}sitemap.xml\n`,
      );
      writeFileSync(
        resolve(dist, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${SITE.siteUrl}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <url>\n    <loc>${SITE.siteUrl}prompt-library/</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.9</priority>\n  </url>\n</urlset>\n`,
      );
      writeFileSync(
        resolve(dist, '404.html'),
        `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>AGORA</title>
    <script>
      const base = location.pathname.startsWith('${SITE.pagesBase}') ? '${SITE.pagesBase}' : '/';
      location.replace(base + location.hash);
    </script>
  </head>
  <body>
    <p>Redirecting to AGORA…</p>
  </body>
</html>
`,
      );
    },
  };
}

function walkFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walkFiles(full));
    else files.push(full);
  }
  return files;
}

function writePrecacheManifest(dist: string) {
  const urls = walkFiles(dist)
    .map((file) => `./${relative(dist, file).replaceAll('\\', '/')}`)
    .filter(
      (url) =>
        url !== './sw.js' &&
        url !== './precache.json' &&
        !url.endsWith('.wasm') &&
        !url.endsWith('.pdf') &&
        !url.startsWith('./prompt-library/preview-') &&
        !url.endsWith('.map') &&
        !url.endsWith('.txt') &&
        !url
          .replace(/^\.\//, '')
          .split('/')
          .some((part) => part.startsWith('.')),
    );
  const worker = resolve(dist, 'sw.js');
  const hash = createHash('sha256');
  for (const url of urls.sort()) hash.update(url).update(readFileSync(resolve(dist, url)));
  const template = readFileSync(resolve(import.meta.dirname, 'public/sw.js'), 'utf8');
  writeFileSync(
    worker,
    template.replace('__BUILD__', hash.update(template).digest('hex').slice(0, 20)),
  );
  writeFileSync(resolve(dist, 'precache.json'), `${JSON.stringify(urls, null, 2)}\n`);
}

function precachePlugin(): Plugin {
  return {
    name: 'agora-precache',
    enforce: 'post',
    closeBundle() {
      writePrecacheManifest(resolve(import.meta.dirname, 'dist'));
    },
  };
}

export default defineConfig({
  base: appBase(),
  plugins: [react(), siteUrlPlugin(), precachePlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        handbook: resolve(import.meta.dirname, 'prompt-library/index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'react';
          }
          if (id.includes('node_modules/dexie')) return 'dexie';
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});
