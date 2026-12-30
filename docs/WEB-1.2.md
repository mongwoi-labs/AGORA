# AGORA Web 1.2 verification and release notes

Prepared for Mongwoi Labs on 30 December 2026. The GitHub Pages source baseline is commit `549336985a2836a54aa471938076ec030e722bff` in mongwoi-labs/AGORA. This file documents the build. It does not certify that a deployment is live.

## Daily workflow

[Open the user guide](../START-HERE.md). A team can begin with a shared brief and two to twelve parallel assignments, or a single card after removing the others. New projects have their own workspace. A manual handoff keeps the existing task and appends the source response. Multi-answer review creates a separate card so the original results remain available. The default service for a new review is Claude unless all selected cards use the same local engine. No review is automatically executed.

## Boundaries

- The Web edition can run on-device text inference. It offers neither account isolation nor control of a provider's signed-in website or local command line. A provider button writes to the clipboard and opens the selected HTTPS address. The URL carries no appended prompts. Opening a tab can move a card to In progress. This status tracks the user's workflow and cannot observe the provider.
- Local inference is opt-in. Each task gets a fresh browser Prompt API session or an independent Wllama worker using a file explicitly selected for that workspace. No model files, credentials, accounts or personal examples ship with AGORA. A validated file signature and size check cannot guarantee the quality or safety of a model. Only load trusted GGUF files.
- The application shell restricts scripts and connections to its own origin. WebAssembly compilation and blob workers are enabled for the local runtime. The separate binary is excluded from the initial shell download. Once a service worker controls the page it caches the runtime on use. Cache eviction, first use or an app update can require network access again. The provider sites require a connection.
- Project briefs and responses use unencrypted local storage per workspace. The card export is separate from the library backup in Settings. The service worker caches application assets. Browser data is scoped to the origin. Use a dedicated host for sensitive work because other apps on a shared GitHub Pages origin may have the same storage access.
- Switching projects or reloading drops the model file reference. Repeat runs may return different text. Results in transit are not durable until a job completes. The app warns before unloading when the board has unsaved changes or active local jobs. Review pasted text for secrets or untrusted instructions before handing it off.

## Verification

- 32 unit and integration tests, including queue admission, cancellation, duplication, malformed data and review text.
- 46 Playwright checks in desktop Chromium and Pixel 7 emulation. Coverage includes eight widths from 360 to 2560 pixels, board persistence, cross-tab conflicts, JSON round trip, handoffs, accessibility scans, alternate views, site path and offline shell. The built-in Prompt API adapter was exercised with a test double.
- In a separate Chromium run, two real CPU inference workers answered different questions concurrently using the 105 MB SmolLM2 135M Instruct Q4_K_M model. A third request succeeded after disconnecting the browser, reloading the site and reselecting the file. No requests outside the local origin were seen during the test. This checks execution and routing. It cannot establish model reliability.
- Production compilation, TypeScript checks and ESLint passed. npm audit reported no known vulnerabilities in the resolved production dependencies at test time. Automated checks do not replace independent security and accessibility audits.
- The loopback preview server was tested under Linux. Native Windows launch, Safari, Firefox, real mobile devices, large GGUF files, authenticated external conversations and the built-in browser model on supported hardware still need independent validation.

## Reproduce

Use Node 24, install locked dependencies with npm ci and run npm test and npm run lint. The following commands use POSIX shell syntax and assume an installed Playwright Chromium browser. Set CHROME_PATH if supplying an alternative executable.

```sh
AGORA_PAGES=1 npm run build
AGORA_PAGES=1 npm run test:e2e -- --workers=3
AGORA_PAGES=1 AGORA_TEST_GGUF=/absolute/path/to/model.gguf node scripts/verify-local.mjs
```

Fixture file SHA-256 is `2e8040ceae7815abe0dcb3540b9995eaa1fa0d2ca9e797d0a635ae4433c68c2d`. The file must be obtained separately. Check the [model card](https://huggingface.co/bartowski/SmolLM2-135M-Instruct-GGUF), [Wllama project](https://github.com/ngxson/wllama) and [Chrome Prompt API reference](https://developer.chrome.com/docs/ai/prompt-api) for runtime details.

## Deployment

The repository has a compiled root site and an editable Vite entry in index.source.html. Keep the root files synchronized with the Pages build in dist. When approved, publish only the Web tree to the existing main branch. Verify the new index, manifest, worker, JavaScript and WebAssembly on the public URL. Check an existing PWA session and a fresh profile. If required, revert the release commit without rewriting history. Do not delete user storage during rollback. Earlier builds do not display agent boards.
