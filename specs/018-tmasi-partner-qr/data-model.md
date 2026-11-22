# Data model: TMASI Partner QR Maker (spec 018)

SQLite (PDO), `~/tmasi-qr/data/qr.sqlite`. Every table carries `workspace TEXT NOT NULL DEFAULT 'tmasi'` (FR-028).
Times are UTC ISO 8601 text. Schema version in `PRAGMA user_version`.

## partners
| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | |
| workspace | TEXT | default `tmasi` |
| code | TEXT | lowercase `[a-z0-9-]{1,20}`, UNIQUE(workspace, code) |
| name | TEXT | required, 1 to 80 chars |
| kind | TEXT | `hotel, operator, insurer, cruise, clinic, other` (tracking-platform list), default `other` |
| contact, note | TEXT | optional (tracking-platform fields, FR-027) |
| landing | TEXT | default `/` |
| active | INTEGER | 1 active, 0 paused |
| ink | TEXT | `navy`, `teal`, `black` (canvas B Colour), default `navy` |
| shape | TEXT | `rounded`, `dots`, `square` (canvas B Shape), default `rounded`; corner eyes are always square (research R7) |
| created_at | TEXT | |

Next code: max numeric `p\d+` + 1, padded to 3 digits. Name lookup is case-insensitive, so one partner never gets two codes.

## scans
| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | |
| partner_id | INTEGER NULL | NULL when the code is unknown |
| code | TEXT | as scanned, normalised lowercase |
| way | TEXT | `wa` or `web` |
| result | TEXT | `ok`, `paused`, `unknown` |
| ts | TEXT | |
| device, os, browser, in_app | TEXT | parsed from the user agent |
| lang | TEXT | first `Accept-Language` tag |
| ip_hash | TEXT | sha256(daily salt + IP), never the raw IP |
| is_bot | INTEGER | link-preview robots, not counted in totals |

Index: (workspace, partner_id, ts), (workspace, ts).

## cases
| Field | Type | Rules |
|---|---|---|
| id | INTEGER PK | |
| case_no | TEXT | `TM-0001` sequence, UNIQUE |
| partner_id | INTEGER NULL | the partner credited (code that came with the conversion); NULL = Direct |
| source | TEXT | `sofia` or `whatsapp` |
| client_name | TEXT | required |
| client_phone | TEXT | optional for pasted cases |
| location, assistance | TEXT | from Sofia's message lines; never insurance or policy numbers |
| touched | TEXT | JSON array of other partner codes from `tm_refs` |
| stage | TEXT | see transitions |
| created_at, updated_at | TEXT | |

### Stages (FR-017)
`enquiry → contacted → quoted → booked → arrived → treated`, and `closed` from any stage. Any stage can be set by hand (corrections allowed); every change writes a `case_events` row.

## case_events
`id, case_id, ts, from_stage, to_stage`.

## settings
`key TEXT PK, value TEXT`: `wa_phone` = `38268939565`, `msg_line1` = `TMASI MEDICAL ASSISTANCE REQUEST`, `site_url` = `https://tmasi.net/`.

## login_attempts
`ip_hash, ts`. 5 failures in 15 minutes lock the login for that IP hash.

## audit_log
`id, ts, action, detail` (partner created, paused, resumed; case created, stage changed; password changed; export).

## Cookies (browser, not database)
`tm_ref` latest partner code; `tm_refs` up to five `code.yyyymmdd` pairs. See research R5.
