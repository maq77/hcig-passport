# Contract: smart link (`/p/`)

Served by `public_html/qr/go.php` through one rewrite in the tmasi.net root `.htaccess`, placed before the existing rules:

```
RewriteRule ^p/([A-Za-z0-9-]{1,20})(/web)?/?$ /qr/go.php?c=$1&w=$2 [L,QSA,NC]
```

## Request
`GET|HEAD https://tmasi.net/p/{code}` (WhatsApp way) or `https://tmasi.net/p/{code}/web` (website way). `{code}` is case-insensitive.

## Behaviour
1. Normalise `{code}` to lowercase. Look it up in `partners` (workspace `tmasi`).
2. Record a `scans` row (way, result `ok|paused|unknown`, device, os, browser, in_app, lang, ip_hash, is_bot). HEAD requests and bots are recorded with `is_bot=1` and never counted.
3. If the code is active: set cookies (research R5), then
   - WhatsApp way: `302 Location: https://api.whatsapp.com/send/?phone={wa_phone}&text={urlencoded "TMASI MEDICAL ASSISTANCE REQUEST\nREF: {CODE}"}&type=phone_number&app_absent=0`
   - website way: `302 Location: https://tmasi.net/?utm_source={code}&utm_medium=partner&utm_campaign=qr`
   - in-app browser (research R3) on the WhatsApp way: `200` HTML "Opening WhatsApp" page (canvas board Client-Opening, approved words), same cookies, script redirect after 300 ms, button `href` = the WhatsApp URL.
4. If the code is paused or unknown: no cookies, `302 Location: https://tmasi.net/`.

## Headers on every response
`Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`.

## Failure rule
If the database cannot be opened, still redirect (step 3 with defaults from settings constants, or home) and write the error to `~/tmasi-qr/data/error.log`. A printed QR must never show an error.

## Acceptance (curl)
- `curl -sI https://tmasi.net/p/P001` → `302`, `Location` starts `https://api.whatsapp.com/send/?phone=38268939565&text=TMASI%20MEDICAL%20ASSISTANCE%20REQUEST%0AREF%3A%20P001`, `Set-Cookie: tm_ref=p001`.
- `curl -sI https://tmasi.net/p/p001/web` → `302` to `https://tmasi.net/?utm_source=p001&utm_medium=partner&utm_campaign=qr`.
- `curl -sI https://tmasi.net/p/NOPE` → `302` to `https://tmasi.net/`, no `Set-Cookie`.
