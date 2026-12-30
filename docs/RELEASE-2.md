# AGORA 2.0.0 release guide

## Compatibility

The public web app retains the /AGORA/ path, database and board storage keys. The schema accepts existing boards and adds optional split position and pair indices. Older versions may reject a board saved in Split. Switch to Grid and export JSON before downgrading. Web, Android and desktop have separate stores. A board backup recreates a project without changing the active project's content. Export settings and library data separately. Export any unsaved changes before refreshing a stale tab.

## Web

Run npm ci with Node 24, npm run lint, npm test, AGORA_PAGES=1 npm run build and AGORA_PAGES=1 npm run test:e2e. Set CHROME_PATH for a system Chromium or install Playwright Chromium. Verify the root export against dist. For local inference testing set AGORA_TEST_GGUF to an absolute trusted SmolLM2 instruct GGUF path and run AGORA_PAGES=1 node scripts/verify-local.mjs. The test checks simultaneous workers, local responses and an offline rerun. Never commit model files.

The service worker caches only first-party shell assets. The GGUF engine is fetched on the first use and cached if possible. A provider tab always requires a network connection. On an update, save work first, accept Reload or close all open AGORA tabs and reopen the original URL. A Pages rollback can restore the prior commit without clearing site data. Keep the /AGORA/ scope.

## Android

Package me.mongwoilabs.agora, version code 20001. Minimum API 26, target 35. A native Java activity renders all four views without a WebView or network permission. The system picker handles file access. The app opens only predefined HTTPS destinations after confirmation. The board format is agora-board-1. Imports create separate projects. An unrecognized provider must be reassigned before launching. Android currently supports up to 12 agents, 50,000 characters per brief or assignment, 160,000 per result and 12 MB per imported file. Export before uninstalling. Use web or desktop for model inference, prompts and notes. Distributed directly outside Google Play.

To build your own APK, put Android SDK Build Tools 35 and a JDK on PATH. Point ANDROID_JAR to platforms/android-35/android.jar, AGORA_KEYSTORE to your private PKCS12 keystore with alias agora and AGORA_PASS_FILE to a private password file. Both files must stay outside this repository. Run bash android/build.sh. Verification uses apksigner, zipalign and the package manifest. A fork should use a separate package ID and key. Official updates require the original key and a greater version code. Never share the private signing identity. The published signing certificate SHA-256 is a9f9a1c76e210dee6bd88b1d57302c4eb1dcc74083a7e5653bb0e5e64aab2981.

## Desktop

From a clean desktop subdirectory, with the web export in ../dist, run npm ci --ignore-scripts and npm run stage. Set ELECTRON_ZIPS to the absolute folder of official Electron 45.8.3 ZIPs for win32-x64, darwin-x64 and darwin-arm64. scripts/package.mjs checks the input digests. Build one target at a time with node scripts/package.mjs win32 x64, then darwin arm64 and darwin x64. Use NSIS 3 with node scripts/windows.mjs. Set RCODESIGN to the absolute path of apple-codesign 0.29.0 and run bash scripts/mac.sh on Linux. This creates evaluation archives with ad hoc Mac signatures, without the extra framework digest that requires native Apple codesign. The desktop release retains Electron and Chromium notices.

Verify with python3 tests/check-archives.py and python3 tests/check-installer.py using Python 3.11+ and full 7-Zip with NSIS support. For an independent smoke test, use a sandbox-enabled Electron 45.8.3 Linux runtime with tests/smoke.cjs, optionally setting AGORA_ASAR and AGORA_TEST_GGUF to absolute paths. Validate OS installation and upgrade on clean target devices separately. No automated login test or provider account is bundled.

## Distribution

The signed Android download is a standalone asset with a recorded checksum. The release workflow verifies that file and builds public desktop downloads on a standard Linux runner. It grants contents write only to the publishing job. Compare release files to the checksums served with that release. New builds can differ due to file metadata. Windows Authenticode and macOS Developer ID notarization have not been applied. The web app is the fallback on managed devices. No auto-updater, billing, privileged permissions or private material is configured.
