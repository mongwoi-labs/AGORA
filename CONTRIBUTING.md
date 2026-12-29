# Contributing to AGORA

Thank you for helping build a careful, local-first workspace.

## Ground rules

- Do not add telemetry, trackers, or required accounts.
- Do not collect third-party passwords, cookies, or tokens.
- Do not simulate AI responses or invent integration capabilities.
- Keep custom and imported URLs on `https`.
- Prefer small, reviewable changes with tests.

## Setup

```bash
npm ci
npm run dev
npm test
npm run lint
npm run typecheck
```

## Pull requests

1. Describe the user-facing change.
2. Note any security or privacy impact.
3. Include tests for validation, storage, or URL handling when those areas change.
4. Do not commit secrets.

See [docs/CONTRIBUTOR_ONBOARDING.md](docs/CONTRIBUTOR_ONBOARDING.md).
