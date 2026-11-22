---
description: "Task list for TMASI Partner QR Maker (spec 018)"
---

# Tasks: TMASI Partner QR Maker

**Input**: `specs/018-tmasi-partner-qr/` (spec.md approved, plan.md, research.md, data-model.md, contracts/, quickstart.md, design/ = canvas board B v13)

**Tests**: included. The spec's success criteria (SC-002 every QR scans, SC-007 no overflow or console errors, SC-008 Sofia unchanged without a code) and his verify-before-done rule require them.

**Owners**: **(Opus)** = main session: QR correctness, security, live systems, motion review, every commit. **(Sonnet)** = Sonnet subagent writing code from the board and contracts; Opus reviews the diff and runs the gates before commit.

**Gates that wait for him**: T003 host check (go), T004 login board (yes), T037 stage upload (go), T038 go-live (go).

## Phase 1: Setup

- [x] T001 Create branch `018-tmasi-partner-qr` from main and scaffold `tmasi-partners/`: `package.json` (scripts `dev` = vite on 127.0.0.1:3018, `api` = `.tools/php/php.exe -S 127.0.0.1:3019 server/router.php`, `build`, `test` = vitest, `test:php`, `test:e2e`), `vite.config.ts` (base `/qr/`, proxy `/qr/api.php` and `/p` to 3019), `tsconfig.json`, `index.html`, `.gitignore` (`.tools/`, `server/.data/`, `dist/`, `node_modules/`); deps react 19, react-dom, framer-motion, tailwindcss 4, qrcode-generator 1.4.4, jsqr, vitest, @playwright/test (Sonnet)
- [x] T002 [P] Install portable PHP 8.3 NTS in `tmasi-partners/.tools/php/` with `pdo_sqlite`, `openssl`, `mbstring` enabled in `php.ini`; confirm `php -v` and `php -m` (Opus)
- [x] T003 Host check on tmasi.net **after his go**: upload one private `public_html/qr-check-<random>.php` that prints only PHP version, `extension_loaded('pdo_sqlite')`, SQLite version and whether `~/tmasi-qr/data/` is writable; read it once; delete it at once; write the result into `research.md` R4 (Opus)
- [x] T004 Add a Login board in board B style to the canvas (`project/B-Login.dc.html`, desktop and phone: password field, "Log in", wrong-password and locked states) and **wait for his yes** on the look and words ("Password", "Log in", "Wrong password", "Too many tries. Try again in 15 minutes.") (Opus)

## Phase 2: Foundational (blocks every story)

- [x] T005 `tmasi-partners/server/lib/bootstrap.php`: data dir (`~/tmasi-qr/data` on the host, `server/.data` locally), constants `WA_PHONE = '38268939565'`, `MSG_LINE1 = 'TMASI MEDICAL ASSISTANCE REQUEST'`, `SITE_URL = 'https://tmasi.net/'`, error log to `data/error.log`; PHP 8.1 syntax only (Opus)
- [x] T006 `tmasi-partners/server/lib/db.php`: PDO SQLite, `journal_mode=WAL`, `synchronous=FULL`, `busy_timeout=4000`, migrations by `PRAGMA user_version`; tables exactly as `data-model.md` (partners `code` "lowercase `[a-z0-9-]{1,20}`, UNIQUE(workspace, code)", `name` "required, 1 to 80 chars", `ink` "navy, teal, black", `shape` "rounded, dots, square"; scans `way` "wa or web", `result` "ok, paused, unknown"; cases `case_no` "TM-0001 sequence, UNIQUE", stages enquiry, contacted, quoted, booked, arrived, treated, closed; case_events; settings; login_attempts; audit_log), every table with `workspace` default `tmasi` (Sonnet)
- [x] T007 `tmasi-partners/server/lib/auth.php`: session cookie HttpOnly, Secure on https, SameSite=Strict; `password_verify` against `data/secrets.php`; CSRF token issue and check (`X-CSRF` header); lockout after 5 failures in 15 minutes per `ip_hash`; audit rows (Opus)
- [x] T008 `tmasi-partners/server/tools/set-password.php`: hidden-input prompt, bcrypt `password_hash`, writes `data/secrets.php` (0600). He runs it himself; the password never enters chat or git (Opus)
- [x] T009 [P] `tmasi-partners/server/router.php` for `php -S` only: `/p/{code}[/web]` → `public/qr/go.php`, `/qr/api.php`, static `/qr/*` from `dist/` (Sonnet)
- [x] T010 [P] `tmasi-partners/src/lib/codes.ts` (normalise to `[A-Z0-9-]{1,20}`, next code `P` + 3 digits, lowercase for storage), `src/lib/message.ts` (exact lines `TMASI MEDICAL ASSISTANCE REQUEST` and `REF: <CODE>`), `src/lib/api.ts` (fetch wrapper, CSRF header, 401 → login) (Sonnet)
- [x] T011 [P] `tmasi-partners/src/lib/qr.ts`: grid from qrcode-generator with EC `H`; module list with the board's radial delays; centre clear `k = floor(n * 0.12)`; **square corner eyes**; inks navy `#0F205C`/`#00797B`, teal `#00676A`/`#0F205C`, black `#1C2229`; rounded 0.86 module radius 30%, dots 50%, square 1.03; 9% quiet zone; `toSvg()`, `toCanvas(px)`, `decodeCheck()` with jsqr, `downloadPng(2048)`, `downloadSvg()` (Opus)
- [ ] T012 [P] `tmasi-partners/src/App.tsx`, `src/main.tsx`, `src/styles.css`: board B shell (navy header, TMASI mark, pill nav Generate / Overview / Cases / Settings, bottom pill nav under 640 px, Log out, toast), Montserrat + Bebas Neue, colours from the board, global `prefers-reduced-motion` (Sonnet, copy from `design/B-Wallet.dc.html`)
- [x] T013 [P] Unit tests `tmasi-partners/tests/unit/{codes,message,qr}.test.ts`: next code and clash rules; message exact text; every ink x shape decodes back at 256 and 1024 px for `https://tmasi.net/p/P001`, `.../P001/web` and a 20-character custom code (Sonnet)

**Checkpoint**: `npm test` green, local API answers `me` with 401.

## Phase 3: User Story 1, generate a partner's WhatsApp QR (P1) MVP

**Goal**: name, optional code, Generate → animated QR, link, PNG, SVG, print card; the link opens WhatsApp with the two lines.
**Independent test**: quickstart scenarios 1 and 2.

- [x] T014 [P] [US1] `tmasi-partners/server/lib/partners.php`: list with counts, save (case-insensitive name match → existing partner; code taken by another → 409 with `usedBy`; empty code → next code), style, active (Sonnet)
- [x] T015 [P] [US1] `tmasi-partners/server/lib/ua.php`: device, os, browser, in-app (`Instagram|FBAN|FBAV|FB_IAB|Line/|TikTok|Snapchat`), bot (`bot|crawl|spider|preview|facebookexternalhit|WhatsApp|TelegramBot|Slackbot|Discordbot|curl|wget|HeadlessChrome`) (Sonnet)
- [x] T016 [US1] `tmasi-partners/server/public/qr/go.php` exactly per `contracts/smart-link.md` (scan row, cookies, 302s, failure rule, headers) (Opus)
- [x] T017 [US1] In-app "Opening WhatsApp" HTML inside go.php, copied from `design/Client-Opening.dc.html` with its approved words (Opus)
- [x] T018 [US1] `tmasi-partners/server/public/qr/api.php` + `.htaccess` (deny all but `go.php`, `api.php`, `index.html`, `assets/`; `X-Robots-Tag: noindex, nofollow`): routes `login`, `logout`, `me`, `partners`, `partner_save`, `partner_style`, `partner_active` per `contracts/admin-api.md` (Opus wires auth; Sonnet writes handlers)
- [ ] T019 [US1] `tmasi-partners/src/components/QrArt.tsx`: board timings (dots 440 ms, delay 120 + distance x 26 ms; eyes 560 ms at 60/150/240 ms; eye centres 420 ms spring; logo 600 ms at 900 ms; scan line 800 ms at 1080 ms; "Ready 🎉" at 1500 ms); rebuild on way, colour or shape change; reduced motion shows the result at once (Opus)
- [ ] T020 [US1] `tmasi-partners/src/components/PhonePreview.tsx`: WhatsApp chat (+382 68 939 565, typing of the two lines, send pulse) and tmasi.net preview (live hero words, Sofia bubble "I’m Sofia. I can help you right now.") as the board (Sonnet)
- [ ] T021 [US1] `tmasi-partners/src/views/Generate.tsx`: New partner panel as board B (form with live code hint, Opens, Colour, Shape, Generate QR / link with spinner; QR preview idle / Building your QR / ready; phone preview; link, Copy link, PNG, SVG, Print card; downloads disabled until `decodeCheck()` passes) (Sonnet; Opus reviews against the board)
- [ ] T022 [US1] `tmasi-partners/src/components/{WalletCard,PrinterSlot}.tsx`: printer slot glow while building, new card slides out, search, flip 0.75 s to the card's QR with its own colour and shape, Pause / Resume, Copy link, PNG, SVG, Print card (Sonnet)
- [ ] T023 [US1] `tmasi-partners/src/views/PrintKit.tsx`: A6 table card, 60 mm sticker, 85 x 55 mm business card from `design/Print-Kit.dc.html`, `@page` CSS, browser Save as PDF (Sonnet)
- [ ] T024 [US1] `tmasi-partners/src/views/Login.tsx` exactly as the board approved in T004 (Sonnet)

**Checkpoint**: MVP. Make a QR locally, curl its link, decode the downloaded PNG.

## Phase 4: User Story 2, know which partner each scan and case came from (P1)

**Independent test**: quickstart scenario 3.

- [x] T025 [US2] `tmasi-partners/server/lib/{scans,cases,stats}.php`: recent scans; case save (REF regex `/REF[\s:#-]*([A-Za-z0-9-]{2,20})/i`, case_no sequence, stage enum, case_events), stage change; overview totals, 30-day series per way, activity feed, ranking by cases then scans with `conv` (Sonnet)
- [x] T026 [US2] api.php routes `overview`, `recent_scans`, `cases`, `case_save`, `case_stage`, `export` (CSV), `password` (Sonnet)
- [ ] T027 [P] [US2] `tmasi-partners/src/views/Overview.tsx` = board B Overview (C's): 5 totals with dots, scans per day stacked WhatsApp / website, Latest activity, Partner ranking with Scan to case, Last 30 days, New QR (Sonnet)
- [ ] T028 [P] [US2] `tmasi-partners/src/views/Cases.tsx`: paste row with "Partner found" or "No REF code: pick from recent scans", Client name, Phone, Save case, stage columns with a stage select (Sonnet)
- [ ] T029 [P] [US2] `tmasi-partners/src/views/Settings.tsx`: number (read only), message preview, Export CSV, Change password (Sonnet)

## Phase 5: User Story 3, Sofia knows the partner and records the case (P2)

**Independent test**: quickstart scenario 4.

- [x] T030 [US3] `tmasi-next/src/lib/partnerRef.ts` (`readRef`, `captureRef`) and mount in `tmasi-next/src/components/site/RootHtml.tsx` per `contracts/sofia-hook.md` (Opus)
- [x] T031 [US3] `tmasi-next/src/content/assist.ts` `buildMessage(a, f, ref?)` (second line `REF: <CODE>`; byte-identical without ref) and `tmasi-next/src/components/AssistChat.tsx` `post()` adds `ref`; unit test for both cases (Opus)
- [x] T032 [US3] `tmasi-partners/server/lib/sofia.php` `tmasi_qr_record_sofia()` and the Form 0 hook in `tmasi-live/qr-<date>/send.php` (copy of the live `mail-fix-2026-11-18/send.php`; quote and contact branches untouched) (Opus)

## Phase 6: User Story 4, the website way (P2)

**Independent test**: quickstart scenario 5.

- [ ] T033 [US4] Website way end to end: `/p/{code}/web` redirect and cookie (go.php), Website toggle rebuild in Generate and on the card back, `captureRef()` on `utm_medium=partner`; add the case to `tests/e2e/website.spec.ts` (Sonnet; Opus reviews)

## Phase 7: User Story 5, premium look and motion (P2)

- [ ] T034 [US5] Playwright `tmasi-partners/tests/e2e/`: generate, cases and website flows at 360, 390 and 1280 px; console clean; no horizontal overflow; reduced motion; keyboard reach (Sonnet writes; Opus runs)
- [ ] T035 [US5] `/impeccable` audit and `review-animations` on the built app against board B; fix what they find (Opus)

## Phase 8: Polish, stage, go-live, record

- [x] T036 `tmasi-partners/tests/php/run.php`: smart-link curl checks of `contracts/smart-link.md`, API 401/403/409/429 (Opus)
- [ ] T037 `tmasi-partners/deploy/assemble.mjs` builds `dist/` and writes `tmasi-live/qr-<date>/` (`public_html/qr/*`, `~/tmasi-qr/lib/*`, the `.htaccess` rule, `send.php`, `backup.sftp`, `upload.sftp`, `rollback.sftp`, `verify.sh`); no file name with `.pl.`; **stage on private paths after his go**; his real phone scans (iPhone and Android camera, Google Lens, Instagram) (Opus)
- [ ] T038 **Go-live after his go**: backup, upload, `.htaccess` rule, `send.php`, tmasi-next live build `v3-live-build-8` with the Sofia change, `verify.sh`, full live scan; rollback ready before the switch (Opus)
- [ ] T039 He sets the real password with `set-password.php`; one labelled test case end to end (QR → WhatsApp, website → Sofia → email + case); test rows removed (Opus + him)
- [ ] T040 Record: HCIG Work entry (`content/registry.js`, `npm run publish`), `~/.claude/skills/hcig/memory/tasks/tmasi-partner-qr.md`, `docs/tmasi-worklog.md`; commit only task files (Opus)

## Dependencies

- Setup (T001 to T004) → Foundational (T005 to T013) → US1 (T014 to T024) → US2 (T025 to T029).
- US3 (T030 to T032) needs T006 and T014 only; it can run beside US2.
- US4 (T033) needs US1. US5 (T034, T035) needs US1 and US2 screens.
- T024 needs his yes on T004. T037 and T038 need his go.

## Parallel examples

- Foundational: T009, T010, T011, T012, T013 together (different files).
- US1: T014 and T015 together; then T019 (Opus) beside T020 and T022 (Sonnet).
- US2: T027, T028, T029 together once T025 and T026 are in.

## Implementation strategy

MVP = Phase 1 to 3 (US1): make a partner's WhatsApp QR and see scans counted. Then US2 (cases and Overview), US3
(Sofia), US4, US5, and the go-live. One brief per Sonnet task, one reviewed commit per task, `npm test` before each.
