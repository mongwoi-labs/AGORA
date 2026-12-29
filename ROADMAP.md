# Roadmap

## v1 — shipped in this repository

Local-first workspace, official provider links, prompt/notes/agent/comparison tools, PWA shell, and Pages-ready static build.

## Later web work

- Optional, carefully reviewed bring-your-own-key adapters only if they can be done without shipping secrets or violating CORS and browser security
- Richer import of community provider configs
- Additional accessibility refinements after real assistive-technology review

## Browser extension roadmap

Not implemented. A future extension could offer a side panel and official-link launching. It must never read third-party cookies, intercept tokens, or bypass provider limits.

## Desktop roadmap

Not implemented. A future desktop shell could wrap the same local database and add filesystem backup. It must keep the same privacy rules as the web app.
