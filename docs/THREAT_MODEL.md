# Threat model

## Assets

Local notes, prompts, comparisons, settings, and exported backups.

## Threats and mitigations

| Threat | Mitigation |
| --- | --- |
| XSS via Markdown | `marked` + DOMPurify allowlist; links rewritten to https with `rel=noopener noreferrer` |
| Malicious backups | Zod schemas, size limits, prototype-pollution key rejection, https checks on imported URLs |
| Unsafe custom provider URLs | Only `https:` allowed; `javascript:`, `data:`, `blob:`, `file:`, and credentialed URLs blocked |
| Dependency compromise | Lockfile installs, `npm audit` in CI, license report |
| Untrusted Markdown | Sanitized preview; no raw HTML execution |
| Prototype pollution | Recursive key scan on JSON import |
| Service worker risks | Same-origin only; third-party AI sites are never cached; versioned cache cleanup |
| Local storage exposure | Documented as unencrypted; optional WebCrypto export; user-controlled deletion |
| Secret leakage | No API keys shipped; no credential forms for third-party accounts |

## GitHub Pages limits

Pages cannot set custom response headers. AGORA therefore ships a Content-Security-Policy via `<meta http-equiv>`. Meta CSP cannot set `frame-ancestors` in all browsers the same way a header can; `frame-ancestors` is still declared. `style-src 'unsafe-inline'` is required for runtime style attributes used by the UI.

## Out of scope

Compromise of a third-party AI provider, a malicious browser extension, or a shared unlocked device.
