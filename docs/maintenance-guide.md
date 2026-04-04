# Maintenance Guide

## Structure

- `index.html`: Page skeleton, SEO metadata, structured data, and component markup.
- `assets/css/main.css`: All custom styles for layout, card visuals, and responsive behavior.
- `assets/js/site-config.js`: Shared runtime configuration and theme color list.
- `assets/js/site-ui.js`: Shared UI helpers (snackbar + common header/about actions).
- `assets/js/app.js`: Feature logic (theme, quote, crypto tools, dialogs, masonry).
- `lib/sm-crypto.js` and `lib/crypto-js.min.js`: Third-party crypto libraries used by the tools card.

## Editing Rules

- Add new visual styles to `assets/css/main.css` instead of inline style attributes.
- Prefer changing `assets/js/site-config.js` for constants and timing knobs.
- Keep common reusable UI operations in `assets/js/site-ui.js`.
- Add or modify feature behaviors in `assets/js/app.js`; keep logic grouped by feature blocks.
- Reuse `SiteUI.showSnackbar()` for user feedback to avoid duplicated notification code.

## Stability Practices

- Any network feature must have timeout and fallback behavior.
- Any layout update that can be triggered frequently should use `scheduleMasonry()`.
- Avoid direct DOM rewrites in multiple places; keep feature updates localized.

## Smoke Check

- Script: `scripts/smoke-check.ps1`
- Run from project root:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\smoke-check.ps1
```

- What it checks:
1. Required local assets exist.
2. Key DOM markers exist in `index.html`.
3. No inline `style=` or `onclick=` regressions.
4. Script load order is `site-config.js` -> `site-ui.js` -> `app.js`.
5. Critical feature markers still exist in `assets/js/app.js`.

## Release Checklist

0. Run smoke check and ensure it passes.
1. Verify page renders on desktop and mobile.
2. Verify quote fallback works when network is unavailable.
3. Verify theme mode and color selection persist across reloads.
4. Verify crypto tools still produce output and copy action works.
5. Verify maintenance dialog interception only affects `cohelper.tech` links.
