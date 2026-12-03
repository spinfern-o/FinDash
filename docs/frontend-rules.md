# Frontend ownership

These rules cover `frontend/`, the canonical website source. Vercel serves that folder
directly, so notes like this one live here in `docs/` instead.
Public URLs remain unchanged. HTML/JS/CSS are buildless; use the existing design tokens.

Claude + Figma may own layouts, components, spacing, typography and responsive styling.
The daily stock workspace (`/stock`) is closed: `backend/lib/app-gate.js` sends it to `/waitlist`, and no page links to it or loads its scripts or styles. Its code below is kept, unused by any page.
`/dashboard` keeps the financial report, imports and invoice photos, and shows no stock.

- Interface words: `frontend/js/stock/language.js` (English and Simplified Chinese).
- Views: `frontend/js/stock/views.js`; interactions: `forms.js`, `main.js`, `files.js`.
- Layout: `frontend/css/stock.css`; reuse `frontend/css/dashboard.css` tokens.
- Shared contract: `frontend/js/stock/ledger.js` is imported by the server too. Coordinate changes to it.
- Do not change API payloads to suit a design; update `docs/contracts/inventory.md` with the backend owner.
- Preserve supplier originals; escape all external text; never insert AI output as HTML.
- Keep photos and pending readings in memory only. Account stock is not cached locally.
- Generated heads/Markdown are owned by `tools/build-pages.py`; run it after page edits.

Before integrating an older Claude branch: rename its old website `docs/` changes to `frontend/`.
Review rename conflicts explicitly. The current root `docs/` contains documentation only;
do not put a second copy of the website there. Design guidance is in
`docs/design/DESIGN-SYSTEM.md`; the code tour is in `docs/README.md`.
