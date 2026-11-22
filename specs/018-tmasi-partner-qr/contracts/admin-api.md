# Contract: admin JSON API (`/qr/api.php`)

Only for the QR Maker app on the same origin. JSON in, JSON out, UTF-8. Every route except `login` needs the session
cookie; every write needs header `X-CSRF: {token}` from `me`. Errors: `{ "error": "<code>", "message": "<text>" }` with
HTTP 400 (bad input), 401 (no session), 403 (bad CSRF), 404, 409 (code already used), 429 (login locked).

Route is the `a` query parameter.

| a | Method | Body / query | Response |
|---|---|---|---|
| `login` | POST | `{ password }` | `{ ok: true, csrf }`; 429 after 5 failures in 15 min |
| `logout` | POST | none | `{ ok: true }` |
| `me` | GET | none | `{ ok: true, csrf }` |
| `partners` | GET | `q` optional | `{ partners: [{ code, name, active, ink, shape, wa, web, cases, treated, created_at }], next }` |
| `partner_save` | POST | `{ name, code?, ink, shape }` | existing partner by name → `{ partner, existed: true }`; new → `{ partner, existed: false }`; code taken by another → 409 `{ usedBy }` |
| `partner_style` | POST | `{ code, ink, shape }` | `{ partner }` |
| `partner_active` | POST | `{ code, active }` | `{ partner }` |
| `overview` | GET | `days=30` | `{ totals: { wa, web, sofia, cases, treated }, series: [{ day, wa, web }], feed: [{ type, title, sub, ts }], ranking: [{ code, name, wa, web, cases, treated, conv }] }` |
| `recent_scans` | GET | `hours=6` | `{ scans: [{ code, way, device, os, ts }] }` |
| `cases` | GET | `stage?`, `partner?` | `{ cases: [{ case_no, name, phone, partner, source, stage, created_at }] }` |
| `case_save` | POST | `{ name, phone?, partner?, paste? }` | server finds `REF: <code>` in `paste` when `partner` is empty; `{ case }` |
| `case_stage` | POST | `{ case_no, stage }` | `{ case }` |
| `export` | GET | `type=partners|scans|cases` | `text/csv` download |
| `password` | POST | `{ current, next }` | `{ ok: true }` |

`ink` ∈ `navy | teal | black`, `shape` ∈ `rounded | dots | square` (canvas board B). Stored on the partner so its QR
always looks the same.

Ranking order: recorded cases, then scans (spec FR-020). `conv` = cases / scans as a percentage with one decimal.
