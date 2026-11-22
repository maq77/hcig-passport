# Research: TMASI Partner QR Maker (spec 018)

Each entry: Decision, Rationale, Alternatives considered. Sources checked 2026-11-22.

## R1. What the printed QR holds
- **Decision**: a TMASI link, `https://tmasi.net/p/P001` (WhatsApp, default) and `https://tmasi.net/p/P001/web` (website).
- **Rationale**: he picked the counted smart link. A redirect we own counts the scan, sets the cookie and lets the number or message change without reprinting. WhatsApp gives no click numbers for wa.me links.
- **Alternatives**: bare wa.me link in the QR (no counting, no cookie, reprint on any change); Meta's own QR API (needs WhatsApp Business Platform, declined).

## R2. The WhatsApp link the smart link opens
- **Decision**: the same form Sofia already uses live: `https://api.whatsapp.com/send/?phone=38268939565&text=<encoded>&type=phone_number&app_absent=0`, text `TMASI MEDICAL ASSISTANCE REQUEST\nREF: P001` (approved 2026-11-22).
- **Rationale**: proven on phones since 2026-11-19 (`tmasi-next/src/components/AssistChat.tsx:194`). About 50 characters, well under Meta's 140 guidance.
- **Alternatives**: `wa.me/38268939565?text=` (equivalent redirect; kept as fallback in the "Opening WhatsApp" page button if testing shows a difference).

## R3. In-app browsers
- **Decision**: user agents with `Instagram|FBAN|FBAV|FB_IAB|Line/|TikTok|Snapchat` get the approved "Opening WhatsApp" page (canvas board Client-Opening) that redirects after 300 ms and shows the "Open WhatsApp" button; everyone else gets a plain 302.
- **Rationale**: vendor guides report wa.me blocked inside some app webviews; phone cameras open the default browser where 302 works. Real-device test in quickstart decides the final list.

## R4. Storage on the tmasi.net host
- **Decision**: SQLite through PDO, file `~/tmasi-qr/data/qr.sqlite` outside `public_html`, WAL, `synchronous=FULL`, `busy_timeout=4000`, schema stamp per version (copied from `medpark-dashboard/lib/bootstrap.php` `mp_db()`). Fallback if `pdo_sqlite` is missing: a fresh cPanel MySQL database through the same PDO code (DSN switch only).
- **Rationale**: proven on GoDaddy cPanel for the tracking platform; one file to back up; no service to run; PHP 8.1.34 on tmasi.net (`tmasi-live/SECURITY-FINDINGS.md:88`).
- **Host check done 2026-11-22 (T003, his go)**: PHP 8.1.34, pdo_sqlite yes (SQLite 3.54.1), pdo_mysql yes, openssl, mbstring, session yes, home writable, mod_rewrite yes; a 302 with Set-Cookie (Secure, SameSite=Lax) passes through. Script deleted (404 after). SQLite path confirmed.
- **Alternatives**: the old `datastore.php` MySQL (rejected: credentials exposed, to be rotated); a hosted DB (new vendor, not needed at this scale).

## R5. Cookies
- **Decision**: `tm_ref=p001` (latest partner) and `tm_refs=p001.20261122,p002.20261123` (up to 5, newest last), `Domain=tmasi.net; Path=/; Max-Age=7776000; Secure; SameSite=Lax`, not HttpOnly (Sofia's script reads it). Values validated `^[a-z0-9-]{1,20}$`.
- **Rationale**: 90 days as approved; names never clash with the tracker's `mp_*`; domain-wide so `www.` and apex both see it; partner code only, no personal data.

## R6. Partner codes
- **Decision**: stored lowercase (`p001`), shown upper (`P001`), auto sequence `P` + 3 digits (grows to P1000), custom codes `[A-Z0-9-]{1,20}`, unique per workspace.
- **Rationale**: the tracking platform lowercases codes (`medpark-dashboard/lib/partners.php` `mp_partner_save`), so the later join is a copy of rows.

## R7. QR rendering and checking
- **Decision**: `qrcode-generator` 1.4.4 (MIT) for the module grid, error correction H, our own SVG: rounded modules (0.86 module), **square corner eyes**, 7x7 centre cleared for the TMASI mark, 9% quiet zone. Before any download the tool rasterises the QR and decodes it with `jsqr`; download stays disabled until the text matches.
- **Rationale**: verified 2026-11-22: rounded corner eyes failed OpenCV's reader; square eyes passed 24/24 (4 codes x 3 module styles x 2 sizes, `scratchpad/qrdecode3.py`).
- **Alternatives**: `qr-code-styling` (less control over per-dot motion); rounded eyes (rejected by the test).

## R8. Admin app stack
- **Decision**: Vite + React 19 + TypeScript + Tailwind 4 + framer-motion, built to static files served from `public_html/qr/`; data only through the PHP JSON API behind the session. Dev on `127.0.0.1:3018`, API on a local `php -S 127.0.0.1:3019`.
- **Rationale**: same React and motion family as tmasi-next; static files suit a host without Node; port by spec number like `tmasi-callcenter` (3017).
- **Alternatives**: PHP-rendered pages like the tracking dashboard (weaker motion, the wallet flip and QR build need React state).

## R9. Login
- **Decision**: one admin, bcrypt hash via PHP `password_hash`, written by a local script he runs himself (`! php tmasi-partners/server/tools/set-password.php`), stored in `~/tmasi-qr/data/secrets.php` (0600). Session cookie HttpOnly, Secure, SameSite=Strict; CSRF token header on every write; 5 failed logins per 15 minutes per IP hash locks the form; `X-Robots-Tag: noindex, nofollow` on `/qr/`.
- **Rationale**: same pattern as `mp_login()` / `mp_csrf()`; the password never appears in chat or git.

## R10. Sofia link
- **Decision**: `tmasi-next/src/lib/partnerRef.ts` reads `tm_ref` (and captures `?ref=` / `utm_source&utm_medium=partner` into the cookie). `buildMessage()` adds `REF: P001` as the second line. `post()` adds `ref`. `send.php` Form 0 records the case after the mail is sent, inside try/catch, and also reads `tm_refs` from the cookie for "partners touched".
- **Rationale**: `chatLeadHtml()` already renders every `Key: Value` line as a lead-card row, so the email shows the code with no design change. The POST is same-origin, so the cookies reach `send.php` too.

## R11. Local PHP for development
- **Decision**: portable PHP 8.3 NTS for Windows (zip from windows.php.net) in a gitignored `tmasi-partners/.tools/php/`, with `pdo_sqlite` and `openssl` enabled. Code avoids anything newer than PHP 8.1.
- **Rationale**: no PHP on this machine; parity with the host for tests and the e2e run.
