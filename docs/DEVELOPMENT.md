# Development

## Requirements

- Node.js 20+
- npm

## Commands

```bash
npm ci
npm run dev
npm test
npm run test:e2e
npm run lint
npm run typecheck
AGORA_PAGES=1 npm run build
```

## GitHub Pages base

Set `AGORA_PAGES=1` so Vite emits `/AGORA/` asset paths from `site.config.ts`. Local development uses `/`.

## Checkpoints

Keep the lockfile committed. Do not add paid services.
