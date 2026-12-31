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

Pages cannot set custom response headers. AGORA therefore ships a Content-Security-Policy via `<meta http-equiv>`. Meta CSP cannot enforce `frame-ancestors`, so that directive is omitted. `style-src 'unsafe-inline'` is required for runtime style attributes used by the UI.

## Out of scope

Compromise of a third-party AI provider, a malicious browser extension, or a shared unlocked device.

## Candidate review on 30 December 2026

The backup reader matches built-in identities against the local catalog and validates custom documentation, privacy and resource addresses. A valid HTTPS address can still deceive users. Inspect domains and never paste credentials into an editor. A malicious application on the same origin can access local browser storage. Deploy on a dedicated origin for stronger isolation.

The service worker now pins a shell cache to a scope and content digest. It handles matching same-scope GET requests, precaches the release manifest and uses the app shell for navigation. Cache cleanup only touches that prefix. The earlier global cleanup logic has been removed. Old cache names outside the new prefix are left alone. Service worker updates wait for user action when an older page remains open.

## Android 2.1 account and prompt boundaries

The exported board does not load intent URLs. Only a provider ID reaches the separate non-exported session activity. The registry supplies the HTTPS home address. Reject ambiguous authority, credentials, arbitrary ports, untrusted top-level domains, unsupported schemes and unexpected navigation. Let platform TLS checks handle bad certificates. Block mixed content, file access, web permissions, popups and native script bridges. A compromised approved origin is still a risk. Show the current domain and keep an external-browser path available. The host list covers page navigation. Embedded resources are controlled by each provider.

Never fall back to a shared WebView profile. Check multi-profile support and verify the assigned profile name before loading a page. Closing a panel removes its slot and requests deletion. Retry deletion of orphaned profiles on the next successful startup. A force-stop can interrupt storage removal. Verify same-provider separation with synthetic, unprivileged fixtures and never use real credentials in tests.

Offline catalogs contain plain text. User field values are inserted once. Templates, notes and downloaded board content can include misleading instructions. Preview prompts before pasting them. Favorite IDs are separate from board exports. Clipboard contents and visible responses may be exposed to other people who have access to the device. There is no automatic submission or model access bundled with Android.
