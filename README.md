# AGORA 2.7

**Beyond Intelligence. Toward Wisdom.**

[Open the workspace](https://mongwoi-labs.github.io/AGORA/) · [Get the free PDF](https://mongwoi-labs.github.io/AGORA/prompt-library/) · [Get AGORA 2.7.0](https://github.com/mongwoi-labs/AGORA/releases/tag/v2.7.0) · [User guide](START-HERE.md) · [Build and verify](docs/RELEASE-2.md)

AGORA brings your AI team together on one dashboard. Assign jobs, open independent provider panels on supported devices and pass results between agents. Project data and usage graphs stay on this device. You decide what to send to external services. Built by Mongwoi Labs.

## Install AGORA 2.7.0

[Windows x64](https://github.com/mongwoi-labs/AGORA/releases/download/v2.7.0/AGORA-2.7.0-Windows-x64-Setup.exe) · [Android APK](https://github.com/mongwoi-labs/AGORA/releases/download/v2.7.0/AGORA-2.7.0-Android.apk) · [Mac Apple silicon](https://github.com/mongwoi-labs/AGORA/releases/download/v2.7.0/AGORA-2.7.0-Mac-Apple-Silicon.zip) · [Mac Intel](https://github.com/mongwoi-labs/AGORA/releases/download/v2.7.0/AGORA-2.7.0-Mac-Intel.zip) · [Checksums](https://github.com/mongwoi-labs/AGORA/releases/download/v2.7.0/SHA256SUMS.txt)

Windows is unsigned. Mac archives use ad hoc signatures without Apple notarization. Leave system protections enabled. If installation is blocked, open the [web workspace](https://mongwoi-labs.github.io/AGORA/).

## API chat

Open **API chat** next to the shared brief. Select a provider or enter a full HTTPS endpoint that accepts OpenAI Chat Completions or Anthropic Messages. Copy the exact model ID from your provider and use a restricted token for that destination. On the web, use a short-lived token from a trusted gateway that allows browser requests (CORS). Keep master keys on your server. Some providers require their own adapter.

Check the destination above the conversation. **Send** submits your message with up to six previous turns. Your board stays separate. Start a new chat to clear messages or disconnect to clear the token too. Stopping a request cannot recall data already sent. Your provider may retain messages or charge for usage.

## Prompt handbook

Choose **Prompt library → Get the free PDF** to preview the 210-page 2027 handbook. Search 100 tasks across 16 chapters and save favorites on this device. Each task pairs a chat prompt with an agent prompt. Share publicly and paste the post URL, or use **Copy link** for private sharing. The browser checks the link format locally. The original PDF is a public resource.

## Team runs

Use **Run team** to select participants and save a project goal. **Parallel** opens independent work. **Relay** moves each completed result to the next assignment. Resume drafts, inspect the handoff and export a Markdown report. The browser and desktop can run supported local models automatically. External sites and the native Android app require manual submission and confirmation.

For a blank window on Windows, see the [upgrade and compatibility instructions](START-HERE.md#upgrading-windows-from-21). Keep the existing profile.

## What you can do

- Create up to 12 agent cards in a project. Give each agent its own role, service and optional local account nickname. Use **Open team** on desktop and Android to open several provider panels together.
- See run counts, percentages and daily activity in **Agent usage**. Filter by agent, provider or account nickname. Successful on-device runs count automatically. Saving a manual result logs it once. Use **Log run** for other completed external work.

- Browse 51 offline prompts in 17 color-coded topics. Try a complete example and its follow-up, copy straight from a card, or choose **Customize** to preview the text with your own details. Add it to a shared brief or an agent. Web and desktop also let you save reusable templates in Prompt studio.
- On Android, open Sessions to run up to 12 AI website tabs in Focus, Pair or Grid. A compatible Android System WebView is required for separate profiles. Use the external browser if a service requires it.
- Create a project from a team template or start with your own roles. Use the team map to focus on an agent.
- Use Grid for an overview, Focus for a single assignment, Pipeline for task status or Split for two adjustable panels.
- Hand off a result, combine selected answers for review and save useful responses to Notes. Use Ctrl/Cmd + K for quick commands.
- Run a compatible GGUF model on your device, with up to two independent local tasks at once for small models. Model files are separate. External providers require manual submission and may have account or payment requirements.
- Export your board to Markdown or portable JSON. Back up settings and library data separately. Local storage and ordinary exports are unencrypted.

## Choose an edition

The web workspace installs as a progressive web app on supported browsers. The native Android APK lets you manage projects, edit assignments, track runs and pass work to another agent offline. Each Android panel uses a dedicated profile that can keep you signed in until you close the panel. Browser links may share a login. Use web or desktop for local inference and notes. The desktop edition keeps up to 12 AI website tabs in independent temporary sessions alongside the dashboard. Use the toolbar to switch tabs or move between groups.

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

For a lightweight offline library, run `npm run portable` and open `artifacts/AGORA-Prompt-Library.html` in a modern browser. Fonts, icons and text are embedded. The file lets you search, star, customize, copy and save text without the full workspace.

The branch root contains the static Pages export, including a versioned offline shell. See the [release guide](docs/RELEASE-2.md) for Android, desktop, CI and recovery.

MIT © Mongwoi Labs. Bundled dependencies retain their own notices in THIRD-PARTY.txt, the font directory and the desktop distributions.
