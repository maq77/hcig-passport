# Contract: Sofia knows the partner and records the case

## tmasi-next (static site)
- New `src/lib/partnerRef.ts`:
  - `readRef(): string | null` returns the `tm_ref` cookie when it matches `^[a-z0-9-]{1,20}$`.
  - `captureRef()` runs once on load (mounted from `RootHtml`): if the URL has `?ref=<code>` or `utm_medium=partner` with
    `utm_source=<code>`, write `tm_ref` and append to `tm_refs` with the same attributes as the server (research R5).
- `src/content/assist.ts` `buildMessage(a, f, ref?)`: when `ref` is set, the second line is `REF: <CODE>` (upper case),
  right after `TMASI MEDICAL ASSISTANCE REQUEST`. Without `ref` the output is byte-for-byte what it is today.
- `src/components/AssistChat.tsx` `post()`: adds `ref=<code>` to the form body when present. Nothing else changes in
  Sofia (same questions, same timing, WhatsApp still opens inside the Send tap).

## send.php (live, Form 0 branch only)
- After the mail to the four inboxes is sent (unchanged), call `tmasi_qr_record_sofia($_POST, $_COOKIE)` from
  `~/tmasi-qr/lib/sofia.php` inside `try { } catch (Throwable $e) { }`, guarded by `is_file()`. The mail result and the
  "success" reply never depend on it.
- Recorded case: `client_name` = `fname`, `client_phone` = `mobile`, `location` and `assistance` parsed from the
  `Location:` and `Assistance needed:` lines of `msg`, `partner` = POST `ref` (else cookie `tm_ref`) if it exists in
  `partners`, `touched` = other codes in `tm_refs`, `source` = `sofia`, `stage` = `enquiry`. Insurance and policy lines
  are ignored.
- Quote and contact branches: untouched.

## Email
`chatLeadHtml()` already renders each `Key: Value` line of `msg` as a lead-card row, so `REF: P001` appears with no
change to the email template.
