# AGORA 1.1.0-rc.1 verification

30 December 2026 · Private local validation · Node 24.24.0 · Chromium 158.0.8127.0 · Playwright with desktop Chrome and Pixel 7 emulation

| Check | Observed result |
| --- | --- |
| ESLint and TypeScript build | Passed |
| Vitest | 26 passed across 8 files |
| Production builds | Both / and /AGORA/ compiled |
| Pages browser journeys | 34 passed across 17 checks in each browser profile |
| Automated accessibility | No serious or critical axe findings on entry or dashboard in these tests |
| Responsive smoke checks | 10 routes at 360, 390, 430, 768, 1024, 1440, 1920 and 2560 CSS pixels. No page exceptions or document overflow above one pixel |
| Images | 27 Chromium screenshots including WebGL rendering via software graphics |
| PWA | Manifest and scoped registration passed. Offline dashboard and notes opened. Chromium returned no installability errors |
| Upgrade simulation | New worker waited for user action. After reload only one AGORA shell remained and an unrelated cache survived |
| Dependency advisory check | npm audit reported zero known vulnerabilities in the resolved tree |
| Release guard | No publish action executed. Pages job is manual in the local package |

Vite issued a chunk-size warning for the deferred Three.js library at approximately 547 kB minified and 134 kB gzip. The renderer is code-split. Offline precaching downloads deferred assets after registration. Opening the entry page does not require initializing WebGL. No physical device performance guarantee is implied.

The validation run caught a mismatch between the landing button label and its accessible name, an offline lookup mismatch involving Vary headers, and an unindexed lookup during workspace deletion. Fixes passed the relevant reruns. See the accompanying evidence logs and the candidate guide for reproduction and remaining release checks.
