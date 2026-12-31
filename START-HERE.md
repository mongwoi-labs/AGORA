# AGORA 2.1

**Beyond Intelligence. Toward Wisdom.**

## Open the workspace

Open [AGORA](https://mongwoi-labs.github.io/AGORA/) without registration, or see [platform downloads](https://mongwoilabs.me/products/agora/). Tap the sphere to find a team member. In desktop, use the top toolbar to open up to four panels and choose a layout. Click the diamond to make a panel the main view. Closing a provider panel ends its local session. A provider task may continue on the service. On Android, use Sessions for dedicated panels or Copy & open for the external browser.

## Prompt library

Select **Prompt library** beside the shared brief. All 51 templates work offline after installation or a complete web visit. Search by task, filter by topic or select a star to keep a local favorite. Choose a template and fill in its fields. Empty fields remain visible as double braces so you can reuse the template.

For a YouTube documentary, look up **Write a documentary script**, then enter the duration, subject, audience and source notes. Check the preview before copying. For the whole team, choose **Add to board** and **Shared brief**. For one assignment, select the agent. New text is appended. Edit it on the board before sharing. On web and desktop, open **Prompt studio → Prompt library** to save an editable version. Review model outputs and verify important claims against original material.

## Android

Download the APK on the Mongwoi Labs product page. Open it from Downloads and install it if your device permits direct installation. Keep Play Protect enabled. Use the web app if Android blocks the installation.

If you have 2.0, export a JSON backup from More and install the new APK over it. Keep your existing app installed.

1. Open Home and write your shared brief. Use Projects to start another board.
2. Tap Edit & reply to change the role, provider and assignment. You can reuse a service on several cards.
3. Choose Copy to session and pick a panel, or choose Copy & open for the external browser. Paste and submit the prompt in the provider’s own interface. Return to Focus and paste the reply into Result.
4. Hand off appends the response to another assignment. View work by status in Pipeline or compare two answers in Split.
5. In More, export a JSON backup or Markdown report. To continue on the web, import the JSON under New project. Projects are saved separately on each device.

### Use separate accounts on Android

1. Choose **Sessions → + Panel**, select a provider and confirm the destination. Sign in through the provider’s own page if supported.
2. Repeat with the same service for another account or choose a different assistant. A maximum of four panels can be open. A project can have up to 12 assignment cards.
3. Tap **Focus**, **Pair** or **Grid**. In Pair the selected panel appears with the next one. Tap a panel’s address to focus it. **Board** takes you back to your project.
4. Open a panel’s menu and choose **Close and clear profile** to remove the device profile. Sign out at the provider first if needed. A provider can retain remote conversations and keep processing an active task.

Use a current Android System WebView with multi-profile support. AGORA offers an external browser if profiles are unavailable. External tabs may share an account. If sign-in, an upload or a link fails inside a panel, use **Open in browser**. The web page cannot access the board unless you paste or share text. Website interactions require internet access and manual submission. Use web or desktop for local model inference. Android can reclaim background pages, so save important work on the board.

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
