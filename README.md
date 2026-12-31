# AGORA 2.1

**Beyond Intelligence. Toward Wisdom.**

[Open the workspace](https://mongwoi-labs.github.io/AGORA/) · [Install AGORA](https://mongwoilabs.me/products/agora/#install) · [User guide](START-HERE.md) · [Build and verify](docs/RELEASE-2.md)

AGORA is a local-first, open-source AI workspace by Mongwoi Labs. Choose a prompt, assign tasks to different AI assistants and compare their answers side by side. Your work stays on your device until you choose to share or export it.

## What you can do

- Browse 51 offline prompts across 17 topics. Search by task, star a favorite, fill in the fields and add the preview to a shared brief or agent. Web and desktop users can also save a copy in Prompt studio.
- On Android, open Sessions to run up to four website panels in Focus, Pair or Grid. A compatible Android System WebView is required for separate profiles. Use the external browser if a service requires it.

- Create a project from a team template or start with your own roles. Use the interactive sphere to focus on an agent.
- Use Grid for an overview, Focus for a single assignment, Pipeline for task status or Split for two adjustable panels.
- Hand off a result, combine selected answers for review and save useful responses to Notes. Use Ctrl/Cmd + K for quick commands.
- Run a compatible GGUF model on your device, with up to two independent local tasks at once for small models. Model files are separate. External providers require manual submission and may have account or payment requirements.
- Export your board to Markdown or portable JSON. Back up settings and library data separately. Local storage and ordinary exports are unencrypted.

## Choose an edition

The web workspace installs as a progressive web app on supported browsers. The native Android APK lets you manage projects, edit assignments, compare replies and hand work to another agent offline. Each Android panel uses a dedicated profile that can keep you signed in until you close the panel. Browser links may share a login. Use web or desktop for local inference and notes. The desktop edition adds up to four panels including the workspace, with independent temporary browser sessions. Desktop installers are evaluation builds. Windows is unsigned and macOS has ad hoc signatures without notarization. Leave system protections enabled and use the web edition if blocked.

AGORA does not control provider websites, automatically submit tasks to external agents, pool accounts, bypass usage limits or include commercial model access. Sign-in support varies. See [Privacy](PRIVACY.md).

## Development

Use Node.js 24 and a clean checkout.

```sh
npm ci
npm run dev
```

For production, edit index.source.html and src. Build with the case-sensitive GitHub Pages base.

```sh
npm run lint
npm test
AGORA_PAGES=1 npm run build
AGORA_PAGES=1 npm run test:e2e
```

The branch root contains the static Pages export, including a versioned offline shell. See the [release guide](docs/RELEASE-2.md) for Android, desktop, CI and recovery.

MIT © Mongwoi Labs. Bundled dependencies retain their own notices in THIRD-PARTY.txt, the font directory and the desktop distributions.
