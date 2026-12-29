# Test report

Date: 2026-12-29

## Gates

| Gate | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | 22 passed |
| `npm run build` | Passed |
| `AGORA_PAGES=1 npm run build` | Passed, assets emitted under `/AGORA/` |
| `npm audit --omit=dev --audit-level=high` | 0 vulnerabilities |
| Secret scan | Clean |
| Playwright root preview | 22 passed |
| Playwright `/AGORA/` preview | 22 passed |

## Coverage

Vitest coverage is concentrated on domain, persistence, and security modules. UI flows are covered by Playwright.

- Statements: 16.71% (224/1340)
- Branches: 11.56% (60/519)
- Functions: 8.52% (52/610)
- Lines: 18.64% (204/1094)

## Journeys covered

- Landing and enter workspace
- Command palette navigation and Ctrl+K
- Note create, persist, and reload
- Unsafe custom provider URL rejection
- Landing axe serious/critical violations: none
- Mobile dashboard navigation
- Hash routes under the configured base path
- Manifest and service worker under the configured base path
- Offline reload of dashboard and notes after the first visit
