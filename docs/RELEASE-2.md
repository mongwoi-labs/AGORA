# AGORA 2.7.0 release guide

## Compatibility

The public web app retains the /AGORA/ path, database and board storage keys. The schema accepts existing boards and adds optional split position and pair indices. Older versions may reject a board saved in Split. Switch to Grid and export JSON before downgrading. Web, Android and desktop have separate stores. A board backup recreates a project without changing the active project's content. Export settings and library data separately. Export any unsaved changes before refreshing a stale tab.

## Run state

Team runs use a private optional field on the existing board. The public board format remains agora-board-1. Desktop keeps the persist:agora-local partition and the original workspace origin. Prior releases can drop newer fields on write. Back up cards and export any run report before downgrading. Reports and portable boards do not restore live run state.

Use tests/unit/teamRun.test.ts and e2e/team-run.spec.ts to exercise duplicate callbacks, manual recovery, cancellation, project isolation, draft persistence, snapshots, handoff input, privacy and event counts. The browser model used in failure scenarios is a test double. The GGUF verification script separately runs real offline Relay after the parallel and restart checks.

## Web

Run npm ci with Node 24, npm run lint, npm test, AGORA_PAGES=1 npm run build and AGORA_PAGES=1 npm run test:e2e. Set CHROME_PATH for a system Chromium or install Playwright Chromium. Verify the root export against dist. For local inference testing set AGORA_TEST_GGUF to an absolute trusted SmolLM2 instruct GGUF path and run AGORA_PAGES=1 node scripts/verify-local.mjs. The test checks simultaneous workers, local responses and an offline rerun. Never commit model files.

The service worker caches only first-party shell assets. The GGUF engine is fetched on the first use and cached if possible. A provider tab always requires a network connection. On an update, save work first, accept Reload or close all open AGORA tabs and reopen the original URL. A Pages rollback can restore the prior commit without clearing site data. Keep the /AGORA/ scope.

## Portable prompt library

Run `npm run test:portable` with Playwright Chromium installed or CHROME_PATH set. This builds a single HTML application using the shared library and checks it via file URL with networking disabled. It verifies both themes, eight viewport widths, clipboard access, a manual fallback, favorites and a downloaded text file. The output is `artifacts/AGORA-Prompt-Library.html`. The file embeds the fonts, licenses and script. The content security policy pins the bundled script by SHA-256. Rebuild after each source change.

## Free PDF editions

Place each original PDF in public/prompt-library and add its file name, title, byte size, page count and SHA-256 to src/features/handbook/packs.ts. Rebuild the Pages export and run the handbook tests. The same browser unlock covers every listed file. Use a new file name for a new edition. The preview and 100-task index describe the first book. Do not cache the PDFs in the app shell.

## Android

Package me.mongwoilabs.agora, version code 20700. Minimum API 26, target 35. The offline board and prompt catalog use native Android views. A non-exported activity in a separate process uses the Internet permission for provider pages. The system picker handles file access. The app opens only predefined HTTPS destinations after confirmation. The board format is agora-board-1. Imports create separate projects. An unrecognized provider must be reassigned before launching. Android currently supports up to 12 agents, 50,000 characters per brief or assignment, 160,000 per result and 12 MB per imported file. Export before uninstalling. Use web or desktop for model inference and notes. Distributed directly outside Google Play.

Sessions checks AndroidX MULTI_PROFILE before any page load. Each slot receives a distinct random profile, verified before navigation. Only trusted HTTPS top-level destinations are accepted. TLS errors use WebView’s default cancellation. The app grants no file access, geolocation, camera, microphone, script bridge or popups. Sign-in availability depends on the site and WebView. An external browser remains available for unsupported flows. The AGORA board sends only provider IDs when opening sessions. Standalone browser links and copied prompts remain manual. Review the [profile API](https://developer.android.com/reference/androidx/webkit/ProfileStore) when changing this lifecycle.

Android and the web share the catalog in src/domain/library.json and topic styling in src/domain/libraryTopics.json. Python 3 generates vector resources during the APK build. The bundled Manrope and DM Serif Display font files have their OFL notices in the APK. Run npm test to validate template completeness and npm run test:e2e to exercise offline use, accessibility and persistence. The first Android build downloads SHA-256-pinned AndroidX WebKit 1.18.0 and selected Core 1.1.0 classes. For offline builds set ANDROID_DEP_CACHE to a directory containing webkit.aar and core.aar from the Google Maven coordinates in android/dependencies.sh. Build tools include Python 3, Bash, curl, zip, unzip and sha256sum.

Before release, upgrade a 2.6 installation with a saved brief, check the retained text, search the library, append a prompt and verify manual provider fallback. Exercise same-service profiles without real credentials on a compatible WebView. Restrict release claims to the checks performed. To check navigation policy locally, compile android/tests/SessionPolicyTest.java together with android/src/me/mongwoilabs/agora/SessionPolicy.java and run me.mongwoilabs.agora.SessionPolicyTest.

To build your own APK, put Android SDK Build Tools 35 and a JDK on PATH. Point ANDROID_JAR to platforms/android-35/android.jar, AGORA_KEYSTORE to your private PKCS12 keystore with alias agora and AGORA_PASS_FILE to a private password file. Both files must stay outside this repository. Run bash android/build.sh. Verification uses apksigner, zipalign and the package manifest. A fork should use a separate package ID and key. Official updates require the original key and a greater version code. Never share the private signing identity. The published signing certificate SHA-256 is a9f9a1c76e210dee6bd88b1d57302c4eb1dcc74083a7e5653bb0e5e64aab2981.

### Android checks without a signing key

Use `bash android/tests/native.sh` from the repository root with a JDK, ANDROID_JAR and the AndroidX dependencies above. Set ROBOLECTRIC_LIB to an absolute directory containing Robolectric 4.15.1 and its transitive JARs, JUnit 4.13.2, the API 35 instrumented Android 15 JAR (12650502-i7), the extracted AndroidX monitor 1.7.2 and espresso-idling-resource 3.6.1 classes, and native graphics support. The script compiles the checked-in Java sources and loads resources from the signed APK. It verifies each prompt against the catalog. Only the profile suite loads the AndroidX test doubles. Native graphics captures go to `android/out/screenshots`. These tests cannot establish that provider sign-in works on a specific device.

To regenerate the bundled static font files, install fontTools with Brotli support and run `python3 android/generate-fonts.py`. Keep the corresponding license files with the package.

## Desktop

The native icons use public/brand/logo-secondary.svg. Run node scripts/icons.mjs from desktop with both npm dependency sets installed and Playwright Chromium or CHROME_PATH available. Android generates its launcher and in-app vectors from that SVG during the build.

From a clean desktop subdirectory, with the web export in ../dist, run npm ci --ignore-scripts and npm run stage. Set ELECTRON_ZIPS to the absolute folder of official Electron 45.8.3 ZIPs for win32-x64, darwin-x64 and darwin-arm64. scripts/package.mjs checks the input digests. Build one target at a time with node scripts/package.mjs win32 x64, then darwin arm64 and darwin x64. Use NSIS 3 with node scripts/windows.mjs. Set RCODESIGN to the absolute path of apple-codesign 0.29.0 and run bash scripts/mac.sh on Linux. This creates evaluation archives with ad hoc Mac signatures, without the extra framework digest that requires native Apple codesign. The desktop release retains Electron and Chromium notices.

Verify with python3 tests/check-archives.py and python3 tests/check-installer.py using Python 3.11+ and full 7-Zip with NSIS support. For an independent smoke test, use a sandbox-enabled Electron 45.8.3 Linux runtime with tests/smoke.cjs, optionally setting AGORA_ASAR and AGORA_TEST_GGUF to absolute paths. Validate OS installation and upgrade on clean target devices separately. No automated login test or provider account is bundled.

### Windows startup gate

Run node tests/windows-integrity.mjs from desktop after packaging to check the executable integrity record against the archive and compare production entry files. The toolbar and the application have separate protocol handlers. Startup records readiness only after the toolbar has a workspace header and the board has laid out its primary control. Recovery offers restart, compatibility mode or close. A nonresponsive boot has a 20-second timeout.

The test harness tests/startup.cjs takes AGORA_ASAR as a path to the application archive and AGORA_TEST_PROFILE as a disposable directory. Run it with Electron 45.8.3 using AGORA_BOOT_TEST=normal and then compatibility with --agora-compatibility on the same profile. Use fresh directories for drop-init, crash, toolbar-fail and stalled. The last case intentionally waits 20 seconds to check the timeout. The harness simulates a missing legacy message and intercepts the native dialog during a deliberate renderer termination. Keep the sandbox enabled.

The distribution workflow requires successful startup on Windows, Apple Silicon and Intel Macs before publication. It verifies the installer hash, installs silently on an isolated runner, checks for a visible responsive window and the dashboard-ready status, reinstalls and checks compatibility and normal mode. The Windows job installs the checksum-verified 2.6 package and upgrades it to 2.7. The founder-approved 2.7 merge on main triggers the official release when its commit subject begins with “Release AGORA 2.7.0” and the 2.7 checksum marker changes. An explicit workflow dispatch from main is available for a retry. Future releases require separate approval. Verify the account panels and recovery screen on real hardware as part of field testing.

## Team dashboard checks

The usage denominator is the count of retained runs in the active project and time range. Dates use the device’s local calendar. The web and desktop app record local completions only after a nonempty response. All external services are manual. Neither renderer monitors provider traffic.

Test `e2e/usage.spec.ts`, `tests/unit/usage.test.ts` and `scripts/verify-local.mjs`. The latter uses an actual GGUF file and verifies both parallel workers, the 50% split, offline persistence and the 66.7% share after a rerun. The Electron test exercises Open team, session reuse, isolated profiles, rejection of unregistered destinations and capacity limits. Android tests use separate API 35 activity, profile-double and native-render suites. Check real provider sign-in on target devices independently.

Before a public rollout, verify the exact source checkpoint, native package identities, download URLs and site metadata. A new release requires founder approval.

## Distribution

The signed Android download is a standalone asset with a recorded checksum. The release workflow verifies that file and builds public desktop downloads on a standard Linux runner. It grants contents write only to the publishing job. Compare release files to the checksums served with that release. New builds can differ due to file metadata. Windows Authenticode and macOS Developer ID notarization have not been applied. The web app is the fallback on managed devices. No auto-updater, billing, privileged permissions or private material is configured.
