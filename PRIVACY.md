# Privacy

AGORA is designed to keep work on the user’s device.

## What AGORA does not do

- No required registration
- No telemetry or analytics
- No advertising trackers
- No collection of third-party passwords, cookies, or session tokens

## What is stored locally

Workspaces, prompts, notes, agent references, comparisons, settings, and backups you export. This data lives in IndexedDB and is **not encrypted** by default.

Optional encrypted export uses the browser’s WebCrypto API and a passphrase you choose. AGORA cannot recover a lost passphrase.

Agent boards use local storage per workspace. They include tasks and pasted results. Export them separately as plaintext JSON or Markdown. Settings backups do not include boards. Use one editing tab per workspace to avoid overwriting changes.

Local AI runs use a selected GGUF file or an existing built-in browser model. The file stays on this device. AGORA loads its WebAssembly runtime from the app origin when first needed. The optional starter link opens Hugging Face. Copy actions place text on the system clipboard. Clipboard history and syncing depend on device settings.

## Leaving AGORA

Opening a provider takes you to that provider’s official site. Their terms and privacy policy apply. AGORA cannot see those conversations.

## No absolute guarantee

Browser storage, device access, and exported files remain the user’s responsibility.

## Installed editions

The Android APK keeps boards and favorite IDs in private app preferences without extra encryption. Import and export use the system picker. Clipboard actions rely on system permissions. On the web, catalog stars are stored in this browser separately from saved templates and backups.

Android 2.1 requests Internet access for provider panels. Sessions runs in a separate process. It stores a random profile name and a provider ID per panel. Android System WebView manages each profile’s site data, including any provider sign-in. Reopening Sessions may reconnect to previously selected providers. AGORA does not read, transfer or automate sign-ins. A panel receives no project text automatically. Do not paste secrets.

Close a panel to remove its local profile. If removal is deferred, close AGORA fully and reopen Sessions on a compatible WebView. Clearing app storage also removes boards, so export projects first. Closing a profile does not delete anything stored by the provider. External links use your browser’s account context.

 The desktop app creates a separate temporary session for each website. Providers process your activity inside their own panels. Closing AGORA does not delete remote data or cancel remote jobs.
