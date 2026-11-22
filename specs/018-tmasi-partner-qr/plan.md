# Implementation Plan: TMASI Partner QR Maker

**Branch**: `018-tmasi-partner-qr` (work on a branch, not main) | **Date**: 2026-11-22 | **Spec**: [spec.md](spec.md) (approved 2026-11-22)

**Input**: Feature specification from `specs/018-tmasi-partner-qr/spec.md`; approved plan `C:\Users\maqmo\.claude\plans\elegant-honking-flurry-of-f53a3d43-4ea9-4f04-823c-338056e1df71.md`; canvas https://claude.ai/artifact/3RKL1NVTYcvTBthrd4aJhQ (board B, v13; copies in `design/`).

## Summary

One private tool on tmasi.net that makes a partner QR in one press, counts every scan, remembers the partner on the
client's phone, and records cases, from the pasted WhatsApp message or by Sofia herself. Three pieces: a PHP smart link
plus JSON API with SQLite outside the web root; a React admin app built exactly as canvas board B (New partner panel with
Colour, Shape, live QR preview and phone preview, the partner wallet, C's Overview, Cases as stage columns, Settings);
and a small change to Sofia in tmasi-next plus the `send.php` Form 0 hook.

## Technical Context

**Language/Version**: PHP 8.1 (host 8.1.34; local 8.3, 8.1 features only); TypeScript 5 / React 19 for the admin app; tmasi-next unchanged stack (Next 16 static export).

**Primary Dependencies**: Vite, React 19, Tailwind 4, framer-motion (same family as tmasi-next), `qrcode-generator` 1.4.4, `jsqr`; PHP core + PDO only (no Composer).

**Storage**: SQLite file `~/tmasi-qr/data/qr.sqlite` (fallback: cPanel MySQL via the same PDO code). See [data-model.md](data-model.md).

**Testing**: Vitest (unit), plain PHP test runner against a temp database, Playwright e2e at 360/390/1280 px, tmasi-next `npm test`.

**Target Platform**: GoDaddy cPanel, Apache + PHP 8.1, SFTP only (no shell, no Node).

**Project Type**: web app (static admin SPA + PHP API) plus a change to an existing static site.

**Performance Goals**: scan to WhatsApp under 2 s on mobile (SC-003); generate to ready QR about 1.2 s of motion.

**Constraints**: one admin login; noindex; no personal data in cookies; email never blocked by the case hook; printed QRs never break; host traps (no `.pl.` in file names, gzip on HEAD).

**Scale/Scope**: tens to low hundreds of partners, thousands of scans a month; 5 admin screens, 1 client page.

## Constitution Check

`.specify/memory/constitution.md` is still the blank template, so it adds no gates. The project's own gates apply and pass:

| Gate | Status |
|---|---|
| Spec approved before build (CLAUDE.md section 7) | Pass: `Status: approved` 2026-11-22 |
| Canvas first, code copies the approved board (his global rule) | Pass for board B v13, client page, print kit. **Login screen not yet on the canvas**: task T004 adds it for his yes before any login code |
| His words only; new words approved | Pass: message, tool words, client page, print card approved 2026-11-22 |
| No live change without his go (deploy, `.htaccess`, `send.php`) | Planned: host check T003 and go-live T040 wait for his go |
| Never delegate credentials, live systems, the final say | Planned: Opus writes go.php, auth, send.php hook and deploys; Sonnet writes UI and CRUD from these contracts; Opus reviews every diff |
| `npm test` green before any commit | Planned in every phase |

Re-check after design: no violations, no complexity table needed.

## Project Structure

### Documentation (this feature)

```text
specs/018-tmasi-partner-qr/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md
├── contracts/        smart-link.md  admin-api.md  sofia-hook.md
├── design/           B-Wallet(.dc.html, -Phone)  Client-Opening  Print-Kit (canvas copies)
├── checklists/       requirements.md
└── tasks.md          (/speckit-tasks)
```

### Source Code

```text
tmasi-partners/                      # new, own package (like tmasi-callcenter/), port 3018
├── package.json  vite.config.ts  index.html  tsconfig.json
├── src/
│   ├── main.tsx  App.tsx            # shell: navy header, pill nav, bottom nav on phones, toast
│   ├── views/                       # Generate (New partner panel + wallet), Overview, Cases, Settings, Login
│   ├── components/                  # QrArt (SVG + build motion), PhonePreview, WalletCard (flip), PrinterSlot, PrintKit
│   └── lib/                         # api.ts, codes.ts, message.ts, qr.ts (grid, decode check, PNG/SVG export)
├── server/
│   ├── public/qr/                   # → public_html/qr/  (go.php, api.php, .htaccess; built app copied here)
│   ├── lib/                         # → ~/tmasi-qr/lib/  (bootstrap, db, auth, partners, scans, cases, stats, ua, sofia)
│   ├── tools/set-password.php
│   └── router.php                   # local php -S only
├── tests/  unit/  php/  e2e/
└── deploy/                          # assemble tmasi-live/qr-<date>/ (backup, upload, rollback, verify)

tmasi-next/src/lib/partnerRef.ts     # new
tmasi-next/src/content/assist.ts     # buildMessage(ref)
tmasi-next/src/components/AssistChat.tsx, site/RootHtml.tsx
tmasi-live/qr-<date>/send.php        # gitignored live copy with the Form 0 hook
```

**Structure Decision**: a separate package, so the QR system stays its own entity (his ask) and can later serve TMASI
Balkan or other brands (`workspace` column) and plug into the tracking platform (same partner fields and lowercase codes).

## Phases
1. Setup and host check (pdo_sqlite, cookie on redirect) with his go.
2. Backend: database, smart link, auth, API (Opus for go.php/auth; Sonnet for CRUD/stats; Opus review).
3. Admin app from board B (Sonnet from the boards; Opus on QR motion and final look).
4. Sofia link in tmasi-next + send.php hook (Opus).
5. Tests, stage on a private path, real phone scans, go-live with backup and rollback, record.

Detail in `tasks.md`.
