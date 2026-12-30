# AGORA 1.1.0

**Beyond Intelligence. Toward Wisdom.**

An open universe of intelligence, built for human potential.

Approved by Mongwoi Labs for publication on 30 December 2026. This release derives from the public AGORA snapshot b503e08acdd9de4496eb374bd57ffe19143e2b42. No other repository is required to build it. Earlier reports dated 29 December describe the baseline only.

## Try it locally

The static archive contains an AGORA directory. Extract the archive and run the following from the directory containing AGORA.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the local workspace](http://127.0.0.1:8080/AGORA/). On Windows use py instead of python3. Keep the exact case and trailing slash. A file URL cannot provide service workers. Use a new browser profile if the local origin already hosts personal data. Stop the server with Ctrl+C. Removing the files leaves local browser data intact.

## First workflow

1. Open the workspace. Use Ctrl or Command + K to find a provider, switch projects or capture a note. The search dialog also finds text inside notes and prompts.
2. Make a researcher workspace and mark it active. In the prompt studio, select the research brief, assign the workspace, fill the variables and copy the result. Saving a version records a deliberate snapshot. Plain Markdown export contains the original template.
3. Open a provider in its own tab. Confirm the domain before continuing. Use the provider's account selector or a separate browser profile. AGORA profiles organize shortcuts and cannot switch authentication sessions.
4. Paste answers into Comparison Lab. Choose the source in each panel, annotate the evidence and score the criteria. Attach the comparison to the same workspace. Export JSON for the structured record or Markdown for reading.
5. Create a note, add references to the prompt and agent, and check the assigned library. Workspaces can use a list or a grid. Duplicating a workspace shares the library references and copies its tasks, bookmarks and comparisons. Deletion removes the workspace's tasks and bookmarks. Comparisons remain available.
6. To share prompts, select templates under Share a collection. Review every field for sensitive material. Only title, body, category and tags are included. Variable values, provider notes, workspace IDs, history and other records are excluded.
7. Before clearing browser data or changing origins, export a backup in Settings. A full restore replaces local content after validation and confirmation. Keep your passphrase separately. A backup from a different origin must be imported manually. The browser's local data is unencrypted.

## Engineering and design

The landing page is static HTML with a deferred procedural canvas. The dashboard uses a separate WebGL2 scene with spherical line geometry, orbital markers, ray picking, camera easing and a provider list. Reduced motion and weaker devices use the list. Pausing the landing animation stores a single local preference. No analytics or AI API requests are required.

The web and installed editions share one React application and schema. Domain records, provider metadata, persistence and input checks live outside the feature screens. The database remains compatible with version 1. Layout is optional and the catalog reconciliation adds missing built-ins without overwriting favorites. The future browser and desktop adapters provide interface definitions only.

Use the official [OpenAI announcement](https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/) to review [the Dots entry point](https://chatgpt.com/dots/start). A shortcut can open this destination. Agent profiles cannot execute remote instructions. The other 15 catalog records retain the baseline's dated verification notes. Some vendor pages block automated requests or require sign-in. Recheck destinations, terms and redirects before a public launch.

## Reproduce verification

Use Node 24, npm and a Chromium installation. The browser package is needed for tests only. CHROME_PATH may specify an existing compatible executable. Shell examples assume a POSIX environment.

```sh
npm ci
npm run lint
npm test
npm audit
npm run build
npx playwright install chromium
AGORA_PAGES=1 npm run test:e2e -- --workers=3
AGORA_PAGES=1 npm run build
node scripts/test-update.mjs
AGORA_PAGES=1 npm run preview:pages
```

While preview runs, use a second terminal for node scripts/capture.mjs. This checks ten routes at eight widths and records representative PNGs. The command overwrites the local screenshot set. Run node scripts/notices.mjs and npm run licenses after dependency changes.

## Release controls

The main branch serves compiled files directly and retains its existing Pages workflow. Both paths use the same build. Edit index.source.html and src. Run AGORA_PAGES=1 npm run build and copy the contents of dist to the repository root. Remove superseded generated assets only. Retain .nojekyll. Check the exact case-sensitive /AGORA/ path before pushing. A push to main can publish changes. Obtain founder approval for future releases.

After approval, use the existing AGORA repository and exact /AGORA/ base. Preserve the current release and export a local backup before switching. Check the live manifest, scope, install flow and offline reload in a clean profile. If a regression appears, restore the last validated static bundle on the same origin and path. Do not clear IndexedDB as a cache recovery step.

## Remaining release checks

- Actual installation and upgrade on physical Android, iOS and desktop devices, including browser-specific prompts and storage eviction.
- VoiceOver, TalkBack, keyboard and device GPU testing. No FPS, Web Vitals or accessibility certification is claimed.
- Live provider account behavior and publication checks. This build contains no remote agent control, embedded chat, API adapters in use, browser extension or desktop binary.
- Browser data can be lost or shared with other applications on the same origin. The scoped cache protects other products from cache cleanup. It cannot provide origin-level isolation. Use a dedicated origin for sensitive data and keep independent backups.
- The current backup reader limits serialized input to 8,000,000 JS string units. Schema limits also apply to individual fields and record counts. Encrypted exports incur additional encoding overhead. A failed export should be resolved before clearing any data.
- Concurrent tabs do not merge conflicting edits. Use one editor at a time. This review covers the supplied specification through the visible start of section 26. An independent security assessment remains outstanding.
