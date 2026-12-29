# Security report

Date: 2026-12-29

## Checks

- `npm audit --omit=dev --audit-level=high`: 0 vulnerabilities
- Secret scan for private keys and common token prefixes: clean
- Custom provider URLs must be https; `javascript:` URLs are rejected in Playwright
- Markdown preview is sanitized with DOMPurify
- Backup import validates schema and rejects prototype-pollution keys
- Service worker caches same-origin requests only
- No API keys, telemetry, or third-party credential forms are shipped

## Residual risk

Local IndexedDB is readable by anyone with access to the browser profile. Encrypted export is optional and passphrase-based. See `docs/THREAT_MODEL.md` and `SECURITY.md`.
