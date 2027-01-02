# Privacy

AGORA is designed to keep work on the user’s device.

## What AGORA does not do

- No required registration
- No telemetry or remote usage analytics
- No advertising trackers
- No collection of third-party passwords, cookies, or session tokens

## API chat

Open **API chat** next to the shared brief. Select a provider or enter a full HTTPS endpoint that accepts OpenAI Chat Completions or Anthropic Messages. Copy the exact model ID from your provider and use a restricted token for that destination. On the web, use a short-lived token from a trusted gateway that allows browser requests (CORS). Keep master keys on your server. Some providers require their own adapter.

Check the destination above the conversation. **Send** submits your message with up to six previous turns. Your board stays separate. Start a new chat to clear messages or disconnect to clear the token too. Stopping a request cannot recall data already sent. Your provider may retain messages or charge for usage.

## What is stored locally

Workspaces, prompts, notes, agent references, comparisons, settings, and backups you export. This data lives in IndexedDB and is **not encrypted** by default.

Optional encrypted export uses the browser’s WebCrypto API and a passphrase you choose. AGORA cannot recover a lost passphrase.

Agent boards use local storage per workspace. They include tasks and pasted results. Export them separately as plaintext JSON or Markdown. Settings backups do not include boards. Use one editing tab per workspace to avoid overwriting changes.

Local AI runs use a selected GGUF file or an existing built-in browser model. The file stays on this device. AGORA loads its WebAssembly runtime from the app origin when first needed. The optional starter link opens Hugging Face. Copy actions place text on the system clipboard. Clipboard history and syncing depend on device settings.

## Team runs and desktop recovery

The current run and drafts are local to one project. Each step keeps the assignment, role, chosen provider and optional nickname at the time you start. Relay adds the previous result to the next prompt. Review the content and destination account before pasting into any external service. A local model can process a handoff automatically while a run is armed.

Board exports exclude run snapshots, drafts, history and account nickname fields. A separately exported Markdown report contains the goal, assignments, role and service names and saved results. Personal information you type into those fields will also appear. Treat reports and model output as untrusted plaintext. The local store, system clipboard and reports have no additional encryption from AGORA.

Desktop replaces its last startup status locally with a version, time, mode and code. No diagnostic record is uploaded. Compatibility mode disables graphics acceleration and uses the original storage partition.

## Agent usage

Each project stores up to 1,000 run events locally. A record contains a time, agent identifier, role, service and optional nickname. Web and desktop also distinguish local completions from manual entries. The run history does not include task text, answers, cookies, tokens, costs or passwords. Labels are unencrypted. Never enter a secret as an account label.

Open Agent usage to undo a recent manual entry or clear the full project history. Prior run details stay in the history after a card is removed or renamed. Labels and usage stay out of portable board exports. Project deletion removes its local record. Removing usage from AGORA has no effect on provider activity or remote records.

On desktop the trusted local dashboard passes a service destination, agent ID and nickname to the panel manager. The provider website receives no profile label or task text from this action. Android transfers only selected service IDs to the Sessions process.

## Sharing the handbook

The public PDF is accessible without registration. The share links open third-party websites only when you select them. AGORA checks the format of a pasted post URL on your device. It never sends that URL to a server, saves it in browser storage or checks your social accounts. Your browser can store an access flag and favorite task numbers. **Copy link** places the handbook address on the clipboard. You choose whether and where to send it.

## Leaving AGORA

Opening a provider takes you to that provider’s official site. Their terms and privacy policy apply. AGORA cannot see those conversations.

## No absolute guarantee

Browser storage, device access, and exported files remain the user’s responsibility.

## Installed editions

The Android APK keeps boards and favorite IDs in private app preferences without extra encryption. Import and export use the system picker. Clipboard actions rely on system permissions. On the web, catalog stars are stored in this browser separately from saved templates and backups.

Android 2.4 requests Internet access for provider panels. Sessions runs in a separate process. It stores a random profile name and a provider ID per panel. Android System WebView manages each profile’s site data, including any provider sign-in. Reopening Sessions may reconnect to previously selected providers. AGORA does not read, transfer or automate sign-ins. A panel receives no project text automatically. Do not paste secrets.

Close a panel to remove its local profile. If removal is deferred, close AGORA fully and reopen Sessions on a compatible WebView. Clearing app storage also removes boards, so export projects first. Closing a profile does not delete anything stored by the provider. External links use your browser’s account context.

The desktop app creates a separate temporary session for each website. Providers process your activity inside their own panels. Closing AGORA does not delete remote data or cancel remote jobs.
