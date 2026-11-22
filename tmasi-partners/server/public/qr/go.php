<?php
/*
 * Smart link (contracts/smart-link.md): tmasi.net/p/P001 (WhatsApp) and tmasi.net/p/P001/web (website).
 * Root .htaccess: RewriteRule ^p/([A-Za-z0-9-]{1,20})(/web)?/?$ /qr/go.php?c=$1&w=$2 [L,QSA,NC]
 * Rule: a printed QR never shows an error.
 */
declare(strict_types=1);

$__lib = getenv('TMASI_QR_LIB') ?: (is_file(dirname(__DIR__, 2) . '/tmasi-qr/lib/bootstrap.php')
    ? dirname(__DIR__, 2) . '/tmasi-qr/lib' : dirname(__DIR__, 2) . '/lib');
require_once $__lib . '/bootstrap.php';
require_once TQ_LIB . '/partners.php';
require_once TQ_LIB . '/scans.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: no-referrer');

$home = TQ_SITE_URL;
$code = tq_code((string)($_GET['c'] ?? ''));
$w = (string)($_GET['w'] ?? '');
$way = ($w === '/web' || $w === 'web') ? 'web' : 'wa';

if (!tq_code_ok($code)) { header('Location: ' . $home, true, 302); exit; }

$dbOk = true;
$result = 'unknown';
try {
    $partner = tq_partner_by_code($code);
    $result = $partner ? ((int)$partner['active'] === 1 ? 'ok' : 'paused') : 'unknown';
    tq_scan_record($partner, $code, $way, $result);
} catch (Throwable $e) {
    $dbOk = false; // keep the partner flow working; the scan is lost, the client is not
    tq_log('go ' . $code . ': ' . $e->getMessage());
}

if ($dbOk && $result !== 'ok') { header('Location: ' . $home, true, 302); exit; }

tq_set_ref_cookies($code);

if ($way === 'web') {
    header('Location: ' . $home . '?utm_source=' . rawurlencode($code) . '&utm_medium=partner&utm_campaign=qr', true, 302);
    exit;
}

$phone = $dbOk ? tq_setting('wa_phone', TQ_WA_PHONE) : TQ_WA_PHONE;
$line1 = $dbOk ? tq_setting('msg_line1', TQ_MSG_LINE1) : TQ_MSG_LINE1;
$wa = 'https://api.whatsapp.com/send/?phone=' . rawurlencode($phone)
    . '&text=' . rawurlencode($line1 . "\n" . 'REF: ' . tq_show($code))
    . '&type=phone_number&app_absent=0';

if (tq_in_app((string)($_SERVER['HTTP_USER_AGENT'] ?? '')) === '') {
    header('Location: ' . $wa, true, 302);
    exit;
}

/* In-app scanners (Instagram, Facebook...) can block WhatsApp: approved "Opening WhatsApp" page (canvas board Client-Opening). */
header('Content-Type: text/html; charset=utf-8');
$waH = htmlspecialchars($wa, ENT_QUOTES, 'UTF-8');
$waJ = json_encode($wa, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
?><!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Opening WhatsApp · TMASI</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Montserrat:wght@500;600;700&display=swap">
<style>
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:#fff;color:#1C2229;font-family:Montserrat,system-ui,sans-serif}
.w{min-height:100%;max-width:440px;margin:0 auto;display:flex;flex-direction:column;align-items:center;padding:28px 28px 32px}
.logo{height:40px;width:auto;animation:in .5s cubic-bezier(.2,.8,.2,1) both}
.mid{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;width:100%}
.ring{position:relative;width:150px;height:150px;display:flex;align-items:center;justify-content:center}
.ring span{position:absolute;inset:0;border-radius:50%;border:2px solid #009A9C;animation:ring 2s ease-out infinite}
.ring span+span{animation-delay:1s}
.disc{width:112px;height:112px;border-radius:50%;background:#fff;box-shadow:0 18px 40px -18px rgba(15,32,92,.45),inset 0 0 0 1px #E2E8F0;display:flex;align-items:center;justify-content:center}
.disc img{height:70px;width:auto}
h1{margin:0;font-family:'Bebas Neue',Montserrat,sans-serif;font-weight:400;font-size:40px;letter-spacing:.03em;color:#0F205C;line-height:1;text-align:center;animation:in .5s cubic-bezier(.2,.8,.2,1) .15s both}
h1 i{font-style:normal;animation:dot 1.2s infinite}h1 i+i{animation-delay:.2s}h1 i+i+i{animation-delay:.4s}
.bar{width:180px;height:4px;margin:18px auto 0;border-radius:4px;background:#E8F6F6;overflow:hidden}
.bar b{display:block;height:100%;background:#009A9C;transform-origin:left;animation:bar 2.2s cubic-bezier(.4,0,.2,1) both}
.foot{width:100%;display:flex;flex-direction:column;align-items:center;gap:14px;animation:in .5s cubic-bezier(.2,.8,.2,1) .6s both}
p{margin:0;font-size:14px;line-height:1.5;color:#54606E;text-align:center}
a.btn{width:100%;height:56px;border-radius:16px;background:#008069;color:#fff;font:700 16px Montserrat,sans-serif;display:flex;align-items:center;justify-content:center;gap:10px;text-decoration:none;animation:nudge 1.4s ease-out 2.3s infinite}
a.btn:focus-visible{outline:3px solid rgba(0,154,156,.55);outline-offset:3px}
small{font-size:12px;font-weight:600;color:#6B7683}
@keyframes ring{0%{transform:scale(.6);opacity:.55}100%{transform:scale(1.9);opacity:0}}
@keyframes in{0%{opacity:0;transform:translateY(14px)}100%{opacity:1;transform:none}}
@keyframes dot{0%,80%,100%{opacity:.2}40%{opacity:1}}
@keyframes bar{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}
@keyframes nudge{0%{box-shadow:0 0 0 0 rgba(0,128,105,.45)}100%{box-shadow:0 0 0 16px rgba(0,128,105,0)}}
@media (prefers-reduced-motion:reduce){*{animation-duration:1ms!important;animation-delay:0ms!important;animation-iteration-count:1!important}}
</style>
</head>
<body>
<div class="w">
  <img class="logo" src="/qr/tmasi-logo.png" alt="TMASI">
  <div class="mid">
    <div class="ring"><span aria-hidden="true"></span><span aria-hidden="true"></span><div class="disc"><img src="/qr/tmasi-mark.png" alt=""></div></div>
    <div>
      <h1 role="status">Opening WhatsApp<i aria-hidden="true">.</i><i aria-hidden="true">.</i><i aria-hidden="true">.</i></h1>
      <div class="bar" aria-hidden="true"><b></b></div>
    </div>
  </div>
  <div class="foot">
    <p>If WhatsApp did not open, tap the button.</p>
    <a class="btn" href="<?= $waH ?>">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.8-.9L3 21l2-5.2A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/></svg>
      Open WhatsApp
    </a>
    <small>tmasi.net</small>
  </div>
</div>
<script>setTimeout(function(){location.href=<?= $waJ ?>;},300);</script>
</body>
</html>
