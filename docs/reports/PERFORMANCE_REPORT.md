# Performance report

Date: 2026-12-29
Target: `http://127.0.0.1:4174/AGORA/`
Tool: Lighthouse 13.9.1

| Category | Score |
| --- | --- |
| Performance | 82 |
| Accessibility | 100 |
| Best practices | 96 |
| SEO | 100 |

| Metric | Value |
| --- | --- |
| LCP | 2.4 s |
| CLS | 0 |
| TBT | 640 ms |
| INP | Not available in this Lighthouse run |

The Three.js sphere is lazy-loaded. Total blocking time is dominated by that optional spatial view. Best-practices scored 96 because Lighthouse logged a CSP inspector issue on the local HTTP preview; the production Pages origin is HTTPS.

These numbers are from the local `/AGORA/` production preview, not from the public Pages URL.
