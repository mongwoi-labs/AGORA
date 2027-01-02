# AGORA 2.7

## API chat

Open **API chat** next to the shared brief. Select a provider or enter a full HTTPS endpoint that accepts OpenAI Chat Completions or Anthropic Messages. Copy the exact model ID from your provider and use a restricted token for that destination. On the web, use a short-lived token from a trusted gateway that allows browser requests (CORS). Keep master keys on your server. Some providers require their own adapter.

Check the destination above the conversation. **Send** submits your message with up to six previous turns. Your board stays separate. Start a new chat to clear messages or disconnect to clear the token too. Stopping a request cannot recall data already sent. Your provider may retain messages or charge for usage.

**Beyond Intelligence. Toward Wisdom.**

## Upgrading Windows from 2.1

1. Save any open work and close every AGORA window. If the previous app is stuck, restart Windows first. Keep the old profile in place.
2. Open the [AGORA-2.7.0-Windows-x64-Setup.exe](https://github.com/mongwoi-labs/AGORA/releases/download/v2.7.0/AGORA-2.7.0-Windows-x64-Setup.exe) file if Windows permits. The installer includes the runtime. Install to the same Windows account. No command file or Node.js installation is needed.
3. Choose **AGORA** in Start. You should see the team dashboard, your existing project and a **Run team** control. A new profile has three agent cards.
4. If the screen is blank or startup stalls, use **Compatibility mode** in the recovery dialog or close AGORA and choose **AGORA (compatibility mode)** from Start. This disables hardware acceleration and uses the same profile. Save work before restarting.
5. If it still fails, keep the exact error or startup code, Windows version and whether compatibility mode worked. The latest status is in the app’s user data directory in **startup.json**. No project export or credentials are needed to report a startup problem. Keep OS protections enabled. The Windows installer is unsigned.

## Open the workspace

Open [AGORA](https://mongwoi-labs.github.io/AGORA/) without registration, or see [platform downloads](https://github.com/mongwoi-labs/AGORA/releases/tag/v2.7.0). Tap the team map to find a team member. In desktop, use the top toolbar to open up to 12 AI tabs and choose a layout. Click the diamond to make a panel the main view. Closing a provider panel ends its local session. A provider task may continue on the service. On Android, use Sessions for dedicated panels or Copy & open for the external browser.

## Bring your team together

1. On **Team dashboard**, select **Add agent** or start with **New project**. Give the agents different responsibilities. You can reuse a service on separate cards with labels such as Work and Personal. Use nicknames only. Never enter sign-in secrets in a board.
2. On desktop, **Open team** opens up to 12 supported provider sessions beside the dashboard. Reopening a card with the same service and label reuses its panel. Different cards open separate temporary sessions. Changing a label can open another panel. Close the old one if you run out of room. On Android, choose up to 12 agents under **Open team**. Confirm new profiles before the pages load. Android reuses sessions by service in panel order. Verify the signed-in account before sending.
3. Use **Copy & open** on web or **Copy to session** on Android. Paste, review and submit each prompt in the provider interface. Your browser may share a session across tabs. Use separate browser profiles when you need different sign-ins.
4. For simultaneous local tasks on web and desktop, choose **Local AI**, attach a compatible model, enable it on your cards, then select **Run local**. Small GGUF files can use two workers at once. Larger files use a single queue. Stop ends local work only.
5. Pass a result to the next agent using **Hand off**. **Tools → Library home** contains saved resources. Previously saved comparisons remain available through search and existing links.

## Run a project

Take a video brief through a source finder, a writer and an editor. Set those roles and tasks on the dashboard, arrange the cards in that order, then choose **Run team**.

1. Select **Relay** for sequential work or **Parallel** for independent tasks. Pick the agents and confirm the goal. The run keeps its own copy of each assignment. Changes to the board apply to future runs.
2. Web and desktop run available local engines on your device. **Pause local work** cancels unfinished computation. **Resume local work** retries pending jobs. If a local engine is missing or cannot handle a prompt, set it up or explicitly switch that step to manual input.
3. For external services and all Android steps, review the prompt. Copy it, open the intended account, submit it there and paste the response into **Agent result**. Saving the result counts a single completed run. Avoid a second entry with **Log run**. A Relay step includes the previous output as quoted material. Treat it as untrusted and verify claims before reuse.
4. Close the run to return to the dashboard. Choose **Resume run** to continue. Drafts stay local. Reloading pauses automatic model work until you resume. Reselect local files after reopening the application.
5. Choose **Export report** for a Markdown copy of the goal, assignments and saved results. Review the plaintext before sharing it. One current or completed run is kept per project. **New run** replaces it after confirmation. Board cards and usage remain.

## Read the graphs

The dashboard shows the last seven calendar days. Open **Agent usage** and choose Today, Last 7 days, Last 30 days or All saved runs. Pick **By agent**, **By service** or **By account label**. The chart divides each count by the total project runs in the selected period. Three of six runs gives a 50% share. Daily bars use the device’s local dates. Cards show their total in saved history. Task status on the board is separate from run counts.

AGORA records a local run only after the model returns a result. Use **Log run** only for external tasks completed outside a team run. Copy, launch, paste, cancel and change of task status do not record usage. Use **Undo** on a recent manual entry to correct a mistake. **Clear project usage** requires confirmation. Provider usage limits, subscription balances, tokens and costs are unavailable.

Each project retains the latest 1,000 events locally. Existing history is preserved. Projects without recorded usage start at zero. Team runs, drafts, usage, account labels and sign-ins are excluded from portable boards. Changing a service clears the current label. Previous entries retain their service and nickname. Removing a card keeps its past contribution in the total until you clear usage.

## Prompt library

Choose **Example** or **View full example** for a complete prompt with editable details and a follow-up question. On the web or desktop, **Your prompt** keeps a separate draft while you experiment.

Choose [Get the free PDF](https://mongwoi-labs.github.io/AGORA/prompt-library/) to browse the 2027 handbook. Preview a pair of pages and search by chapter or task. Post the link yourself on X, Facebook or LinkedIn, copy the link to that post and use **Paste → Unlock PDF**. For private sharing, select **Copy link** and send the link to anyone you choose. Both routes reveal **Download PDF**. The browser checks URL format only and saves the unlock on the current device. If clipboard access is unavailable, select and copy the link manually. No follow, registration or email is required.

Open **Prompt library** next to the shared brief. All 51 prompts work offline after installation or a complete web visit. Each of the 17 topics has a name, icon and color. Search by task, filter by topic or use the star to keep a favorite on this device.

1. Choose **Copy prompt** on a card, paste the text into your preferred assistant, then send it yourself. The prompt asks the assistant to gather the details it needs. Copying leaves your board unchanged.
2. To include your own details first, select **Customize**. For example, in **Write a documentary script**, enter 12 minutes and a subject such as the history of paper money. Add the intended audience and any sources. The preview updates as you type. Any missing fields appear in brackets with a request for clarification.
3. Choose **Copy** for the preview or **Add to board** for the team. Select **Shared brief** or a specific agent. Existing text stays in place. Check the result before sharing.
4. On web and desktop, choose **Prompt studio → Prompt library → Customize → Save to studio** to keep a reusable template. Empty fields stay editable as `{{variables}}`.

If your browser blocks clipboard access, copy the selected text manually. Copied text is available to the system clipboard. Avoid including credentials or sensitive data. Always check generated facts against original sources.

### Library without installation

Download **AGORA-Prompt-Library.html** and open it with a modern browser. The file works offline. Choose **Customize → Save .txt** to download the preview as plain text. Favorites depend on your browser allowing local storage for that file. For team assignments, use the full workspace.

## Android

Before updating, choose **More → Export board · JSON** for each project you want to back up. Install the signed APK over the existing app to keep local data. Avoid uninstalling first. Get the [current APK](https://github.com/mongwoi-labs/AGORA/releases/download/v2.7.0/AGORA-2.7.0-Android.apk) from the project release. Open it from Downloads and install it if your device permits direct installation. Keep Play Protect enabled. Use the web app if Android blocks the installation.

If you have 2.0, export a JSON backup from More and install the new APK over it. Keep your existing app installed.

1. Open Home and write your shared brief. Use Projects to start another board.
2. Tap Edit & reply to change the role, provider and assignment. You can reuse a service on several cards.
3. Choose Copy to session and pick a panel, or choose Copy & open for the external browser. Paste and submit the prompt in the provider’s own interface. Return to Focus and paste the reply into Result.
4. Hand off appends the response to another assignment. Track assignments in Pipeline or keep two agents in view with Split.
5. In More, export a JSON backup or Markdown report. To continue on the web, import the JSON under New project. Projects are saved separately on each device.

### Use separate accounts on Android

1. Choose **Sessions → + Panel**, select a provider and confirm the destination. Sign in through the provider’s own page if supported.
2. Repeat with the same service for another account or choose a different assistant. You can open 12 AI tabs. Swipe the tab strip and tap a name to bring that group into the grid. Tall phones can show six sites at once. Smaller screens may show fewer. A project can have up to 12 assignment cards.
3. Choose **Compact** on the board for smaller assignment cards. In Sessions, tap **Focus**, **Pair** or **Grid**. In Pair the selected panel appears with the next one. Tap a panel’s address to focus it. **Board** takes you back to your project.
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
