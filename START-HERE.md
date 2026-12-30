# AGORA 2.0

**Beyond Intelligence. Toward Wisdom.**

## Open the workspace

Open [AGORA](https://mongwoi-labs.github.io/AGORA/) without registration, or see [platform downloads](https://mongwoilabs.me/products/agora/). Tap the sphere to find a team member. In desktop, use the top toolbar to open up to four panels and choose a layout. Click the diamond to make a panel the main view. Closing a provider panel ends its local session. A provider task may continue on the service. On Android, provider links open externally after confirmation.

## Android

Download the APK on the Mongwoi Labs product page. Open it from Downloads and install it if your device permits direct installation. Keep Play Protect enabled. Use the web app if Android blocks the installation.

1. Open Home and write your shared brief. Use Projects to start another board.
2. Tap Edit & reply to change the role, provider and assignment. You can reuse a service on several cards.
3. Choose Copy & open and confirm the destination. Paste and submit the prompt in the provider’s own interface. Return to Focus and paste the reply into Result.
4. Hand off appends the response to another assignment. View work by status in Pipeline or compare two answers in Split.
5. In More, export a JSON backup or Markdown report. To continue on the web, import the JSON under New project. Projects are saved separately on each device.

The native app keeps the board offline and opens provider sites externally. Use web or desktop for local inference and the extended workspace tools.

## Optional local web preview from source

1. Extract the entire ZIP. Keep its folders together.
2. Install [Node.js 24](https://nodejs.org/) if needed. On Windows, open **Start-AGORA-Web.cmd** in the AGORA folder. On macOS or Linux, open a terminal there and run `node scripts/open-web.mjs --open`.
3. Keep the terminal open. If no browser opens, visit [AGORA on this computer](http://127.0.0.1:47826/AGORA/). Press Ctrl+C to stop the preview.

The compiled site is included. No npm install, provider key or AGORA account is required. The local preview and GitHub Pages have separate browser storage.

## First project

Choose **New project**. For example, choose **Build software** and ask for a small study tracker with a one-week calendar. Give the architect the constraints, ask the developer for an implementation and have the QA engineer design acceptance tests.

- **Grid** lets you edit the cards together. Change the role or AI service on each card. Duplicate a role using its three-dot menu.
- **Focus** gives one assignment room for a long answer.
- **Pipeline** groups work by status. Open a ticket to return to its assignment.
- **Split** puts two assignments side by side. Choose different agents, swap them or move the divider with the arrow keys. On phones, the panels stack.

**Copy & open** copies the role, shared brief and assignment to your system clipboard. Paste in the provider tab, submit there, then paste the response into Result. Clipboard permissions vary. If copying fails, return to AGORA for the manual copy field. Provider tabs share browser sign-in. Repeating a provider does not create independent accounts, quotas or agent memories.

**Hand off** adds one response to another assignment. **Review** lets you select responses and make a new synthesis, challenge or action-plan assignment. Check the preview before sharing any private content. Agent answers may contain errors, misleading instructions or confidential data. Review never submits to a website automatically.

## Use two real local agents

1. Select **New project → Blank team**. Give one agent a short question and the other a different one.
2. Open **Local AI**. Follow the optional 105 MB starter link and select the downloaded GGUF file. You can also use a compatible trusted GGUF instruction model under 1 GiB. No model is included.
3. Select **Use file on all cards**, then **Run local (2)**. The first run loads the runtime. The queue allows two simultaneous jobs for small models and one for files above 256 MiB. Each card uses a fresh session. On compatible browsers an existing built-in model is also available.
4. Stop a job on its card. CPU speed, browser support and memory vary. Use short assignments. GGUF runs accept at most 1,536 input tokens and produce up to 256 output tokens. The small starter is for testing and can be unreliable. Reselect the model after leaving the workspace or reloading.

## Keep your work

- Agent boards save locally, without encryption. Use the download icon to save Markdown or a reusable JSON backup. Restore with **New project → Restore a board from a JSON backup**. A restore creates a separate project.
- Save important responses to Notes as well. Settings backups cover the library and preferences separately. Export both before changing browser, clearing storage, or moving between the preview and the public site.
- The board warns if another tab has changed the same project. Export your unsaved version before reloading. Custom provider and profile references require those records on the destination device.
- The local model file is never included in an export. Keep model files on your own device and use trusted sources. External services have their own usage rules and may charge for use.
