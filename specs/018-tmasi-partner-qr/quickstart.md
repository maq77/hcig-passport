# Quickstart: validate the TMASI Partner QR Maker (spec 018)

## Prerequisites
- Node 24, portable PHP 8.3 in `tmasi-partners/.tools/php/` (research R11).
- `cd tmasi-partners && npm install`.
- Local password: `! tmasi-partners/.tools/php/php.exe tmasi-partners/server/tools/set-password.php` (he types it; never in chat).

## Run locally
- API: `npm run api` → `php -S 127.0.0.1:3019 -t server/public server/router.php` (data in `server/.data/`, gitignored).
- App: `npm run dev` → `http://127.0.0.1:3018/qr/` (Vite proxies `/qr/api.php` and `/p/` to 3019).

## Scenarios (each maps to the spec)
1. **Generate a WhatsApp QR (US1)**: log in, type "Hotel Test", leave the code empty, keep WhatsApp, press Generate QR / link.
   Expect P001 (or the next code), the build animation, the phone preview typing `TMASI MEDICAL ASSISTANCE REQUEST` / `REF: P001`,
   and a new card sliding out of the printer slot. PNG and SVG download only after the decode check passes.
2. **Smart link (US1, FR-007 to FR-013)**: `curl -sI http://127.0.0.1:3019/p/P001` → 302 to the WhatsApp URL with the
   two lines and `Set-Cookie: tm_ref=p001`; `/p/P001/web` → 302 to the site with `utm_source=p001`; unknown and paused
   codes → home, no cookie; `-A "facebookexternalhit/1.1"` → recorded as bot, not counted.
3. **Cases (US2)**: paste "Hi\nREF: P001" into Cases → "Partner found: P001"; save with a name; move it to Treated;
   Overview ranking shows the case and the scan-to-case figure.
4. **Sofia (US3)**: in tmasi-next with a `tm_ref=p001` cookie, finish Sofia: the WhatsApp URL contains
   `REF%3A%20P001` on the second line, the POST body has `ref=p001`, and the local send.php stub writes an Enquiry case.
   Without the cookie the message is unchanged (`npm test` in tmasi-next).
5. **Website way (US4)**: switch a generated partner to Website; the QR rebuilds; scan the local link; the cookie is set.
6. **Look and motion (US5)**: Playwright at 360, 390 and 1280 px: no console errors, no horizontal overflow, reduced
   motion shows results at once, every control reachable by keyboard.

## Tests
- `npm test` (Vitest): code sequence and "already used", message lines, every QR style decoded back with `jsqr` at 256
  and 1024 px, cookie parsing, REF detection in pasted text.
- `npm run test:php`: smart-link and API checks against a temporary database (login lockout, CSRF, 409 on clash).
- `npm run test:e2e` (Playwright): scenarios 1, 3, 5, 6.

## Live check (after his go)
`tmasi-live/qr-<date>/verify.sh`: the curl checks of `contracts/smart-link.md` on tmasi.net, `/qr/` answers with
`X-Robots-Tag: noindex`, the old site pages unchanged; then his own phone scans of both ways (iPhone and Android camera,
Google Lens, Instagram scanner) and one labelled test case end to end, removed after.
