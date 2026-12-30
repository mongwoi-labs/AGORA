# AGORA

**AGORA v1.1.0** · [Guide and verification](docs/CANDIDATE.md) · [Current test report](docs/reports/CANDIDATE_TESTS.md)

**Beyond Intelligence. Toward Wisdom.**

An open universe of intelligence, built for human potential.

AGORA — Beyond Intelligence. Toward Wisdom. An open-source, privacy-first AI workspace designed to unify AI assistants, agents, prompts and projects through an immersive 3D interface. Built for intellectual freedom, human creativity and limitless discovery. An initiative by Mongwoi Labs.

AGORA is an open-source, local-first universal AI productivity workspace by [Mongwoi Labs](https://mongwoilabs.me). It helps people organize AI providers, prompts, notes, agent references, and comparison work without an account, server, or telemetry.

Founder: Mongwoiching Marma · GitHub: `@mongwoi-labs` · Repository: [mongwoi-labs/AGORA](https://github.com/mongwoi-labs/AGORA)

## What AGORA is

- A local-first workspace for multi-provider AI work
- A prompt studio with Markdown, variables, and version history
- A notes studio with sanitized Markdown rendering
- An agent gallery for GPTs, Claude projects, Grok, and custom references
- A comparison laboratory that uses **manual response import only**
- A provider registry of verified official links

## What AGORA is not

- It does not sign in to ChatGPT, Claude, Grok, Gemini, or any other provider
- It does not read, intercept, or store third-party conversations, cookies, or passwords
- It does not simulate AI responses
- It does not ship API keys or call provider APIs in v1
- It does not include a browser extension or desktop app

## Quick start

```bash
npm ci
npm run dev
```

Production build for GitHub Pages (`/AGORA/`):

```bash
AGORA_PAGES=1 npm run build
AGORA_PAGES=1 npx vite preview --base /AGORA/
```

Open [AGORA](https://mongwoi-labs.github.io/AGORA/). The repository root includes the compiled GitHub Pages release. Edit index.source.html and src, then rebuild before publishing. See [the release guide](docs/CANDIDATE.md).

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local development |
| `npm run build` | Typecheck and production build |
| `npm test` | Unit, integration, and security tests |
| `npm run test:e2e` | Playwright journeys |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |

## Privacy

Workspace data stays in this browser’s IndexedDB. Local storage is not encryption. See [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md).

## License

MIT © 2026 Mongwoi Labs. See [LICENSE](LICENSE).
