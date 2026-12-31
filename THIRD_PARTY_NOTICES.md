# Third-party notices

AGORA depends on open-source packages installed from npm. Direct runtime dependencies:

| Package | License |
| --- | --- |
| react / react-dom | MIT |
| three | MIT |
| dexie | Apache-2.0 |
| zustand | MIT |
| zod | MIT |
| lucide-react | ISC |
| marked | MIT |
| dompurify | Apache-2.0 OR MPL-2.0 |
| motion | MIT |

A full lockfile license listing is generated at `docs/reports/DEPENDENCY_LICENSE_REPORT.md`.

DOMPurify is dual-licensed Apache-2.0 OR MPL-2.0. AGORA uses it under Apache-2.0, which is compatible with distributing this MIT application.

Dexie is Apache-2.0, which is compatible with MIT distribution when notices are preserved.

AGORA 1.1 includes locally hosted Latin subsets of Manrope (variable) and DM Serif Display from Fontsource 6.0.0. The accompanying SIL Open Font License files are in public/fonts. The distribution includes runtime dependency notices in THIRD-PARTY.txt.

## Android sessions

AndroidX WebKit 1.18.0 and selected Core 1.1.0 classes are from the Android Open Source Project, licensed under Apache 2.0. The APK includes the license and notice in assets. Pinned inputs and class selection are recorded in android/dependencies.sh. The operating system supplies the WebView engine.
