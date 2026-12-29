# Accessibility report

Date: 2026-12-29

- Lighthouse accessibility on the `/AGORA/` production preview: 100
- Playwright + axe on the landing page: no serious or critical violations
- Skip link moves focus to `#main` without changing the hash route
- Command center and search dialogs expose dialog roles and keep keyboard focus in the search field
- The Agora Sphere includes a keyboard and screen-reader list of providers
- Forms use visible labels
- Focus styles are present on interactive controls

Known limit: GitHub Pages cannot send an HTTP CSP header. The app ships a meta CSP instead.
