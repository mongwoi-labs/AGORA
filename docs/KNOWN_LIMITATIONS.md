# Known limitations

AGORA v1 is a static, local-first workspace. These limits are intentional.

- AGORA does not sign in to ChatGPT, Claude, Grok, Gemini, or any other provider.
- AGORA does not call provider APIs and does not simulate model responses.
- Comparison Lab accepts manually imported text only.
- Bring-your-own-key adapters are present as unimplemented stubs and are not offered in the UI.
- Browser IndexedDB is not encryption. Optional encrypted export uses a passphrase the user must keep.
- GitHub Pages cannot set custom HTTP headers. CSP is delivered through a meta tag.
- Hash routing is used so deep links work on Pages without server rewrites.
- The Agora Sphere uses WebGL when the device can support it. A 2D map and a keyboard list remain available.
- Third-party provider sites need a network connection. Offline mode covers the AGORA shell and local data only.
- There is no browser extension, desktop app, or account sync in v1.
