# Architecture

AGORA is a single Vite + React + TypeScript application. A monorepo was considered and rejected: v1 has one deployable static client, no server, and no separate packages that would justify the extra tooling.

## Layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| UI | `src/features`, `src/design-system` | Screens, dialogs, command center |
| Domain | `src/domain` | Types, schemas, templates, prompt helpers |
| Provider registry | `src/providers` | Built-in official destinations |
| Adapters | `src/adapters` | Future host interfaces; no fake apps |
| Persistence | `src/persistence` | Dexie, seed, backup/restore |
| Security | `src/security` | URL checks, Markdown sanitization, crypto, pollution guards |
| PWA | `src/pwa`, `public/sw.js` | Service worker registration and shell cache |

## Routing

Hash routing is used so GitHub Pages can serve `/AGORA/` without a custom server. Example: `/AGORA/#/notes`. The case-sensitive base lives in `site.config.ts`.

## Data

IndexedDB via Dexie, schema version 1. Zod validates backups. Transactions wrap restore.

## 3D

The Agora Sphere is lazy-loaded. Weak devices, missing WebGL, or disabled 3D use the 2D constellation. A keyboard list is always available.
