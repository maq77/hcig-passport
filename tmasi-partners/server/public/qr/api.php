<?php
/* Admin JSON API (contracts/admin-api.md). Only for the QR Maker app on the same origin. */
declare(strict_types=1);

$__lib = getenv('TMASI_QR_LIB') ?: (is_file(dirname(__DIR__, 2) . '/tmasi-qr/lib/bootstrap.php')
    ? dirname(__DIR__, 2) . '/tmasi-qr/lib' : dirname(__DIR__, 2) . '/lib');
require_once $__lib . '/bootstrap.php';
require_once TQ_LIB . '/auth.php';
require_once TQ_LIB . '/partners.php';
require_once TQ_LIB . '/scans.php';
require_once TQ_LIB . '/cases.php';
require_once TQ_LIB . '/stats.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');

function tq_out(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function tq_err(int $status, string $code, string $message, array $extra = []): void {
    tq_out(['error' => $code, 'message' => $message] + $extra, $status);
}
function tq_partner_counts(string $code): ?array {
    foreach (tq_partners_list() as $p) if ($p['code'] === tq_show($code)) return $p;
    return null;
}

$a = (string)($_GET['a'] ?? '');
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$raw = (string)file_get_contents('php://input');
$body = $raw !== '' ? (json_decode($raw, true) ?: []) : [];
$str = fn(string $k, int $max = 200): string => mb_substr(trim((string)($body[$k] ?? '')), 0, $max);

/* Same-origin only for writes. */
if ($method === 'POST') {
    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    $host = (string)($_SERVER['HTTP_HOST'] ?? '');
    if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== preg_replace('~:\d+$~', '', $host)) {
        tq_err(403, 'origin', 'Not allowed');
    }
}

try {
    if ($a === 'login') {
        if ($method !== 'POST') tq_err(405, 'method', 'POST only');
        $r = tq_login((string)($body['password'] ?? ''));
        if ($r === 'ok') tq_out(['ok' => true, 'csrf' => tq_csrf()]);
        if ($r === 'locked') tq_err(429, 'locked', 'Too many tries. Try again in 15 minutes.');
        if ($r === 'unset') tq_err(503, 'unset', 'No password is set yet.');
        tq_err(401, 'wrong', 'Wrong password');
    }

    if (!tq_logged_in()) tq_err(401, 'auth', 'Log in');
    if ($method === 'POST' && !tq_csrf_ok()) tq_err(403, 'csrf', 'Reload the page');

    switch ($a) {
        case 'me':
            tq_out(['ok' => true, 'csrf' => tq_csrf()]);

        case 'logout':
            tq_logout();
            tq_out(['ok' => true]);

        case 'partners':
            tq_out(['partners' => tq_partners_list((string)($_GET['q'] ?? '')), 'next' => tq_show(tq_next_code())]);

        case 'partner_save':
            $r = tq_partner_save($str('name', 120), $str('code', 40), $str('ink', 10), $str('shape', 10));
            if ($r['status'] === 'invalid') tq_err(400, 'invalid', 'Write the partner name.');
            if ($r['status'] === 'clash') tq_err(409, 'clash', $r['code'] . ' is already used by ' . $r['usedBy'] . '.', ['usedBy' => $r['usedBy'], 'code' => $r['code']]);
            tq_out(['partner' => tq_partner_counts((string)$r['partner']['code']), 'existed' => $r['status'] === 'existed', 'next' => tq_show(tq_next_code())]);

        case 'partner_style':
            $p = tq_partner_style($str('code', 40), $str('ink', 10), $str('shape', 10));
            if (!$p) tq_err(404, 'missing', 'Partner not found');
            tq_out(['partner' => tq_partner_counts((string)$p['code'])]);

        case 'partner_active':
            $p = tq_partner_active($str('code', 40), (bool)($body['active'] ?? false));
            if (!$p) tq_err(404, 'missing', 'Partner not found');
            tq_out(['partner' => tq_partner_counts((string)$p['code'])]);

        case 'overview':
            tq_out(tq_overview((int)($_GET['days'] ?? 30)));

        case 'recent_scans':
            tq_out(['scans' => tq_recent_scans((int)($_GET['hours'] ?? 6))]);

        case 'cases':
            tq_out(['cases' => tq_cases_list()]);

        case 'case_save':
            $name = $str('name', 120);
            if ($name === '') tq_err(400, 'invalid', 'Write the client name.');
            $code = tq_code($str('partner', 40));
            if ($code === '') $code = tq_ref_in_text($str('paste', 4000));
            if ($code !== '' && !tq_partner_by_code($code)) $code = '';
            $c = tq_case_insert('whatsapp', $name, $str('phone', 40), $code);
            tq_out(['case' => $c]);

        case 'case_stage':
            $c = tq_case_stage($str('case_no', 20), strtolower($str('stage', 20)));
            if (!$c) tq_err(400, 'invalid', 'Unknown case or stage');
            tq_out(['case' => $c]);

        case 'export':
            $type = (string)($_GET['type'] ?? 'cases');
            $type = in_array($type, ['partners', 'scans', 'cases'], true) ? $type : 'cases';
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="tmasi-' . $type . '-' . gmdate('Y-m-d') . '.csv"');
            tq_audit('export', $type);
            echo tq_export_csv($type);
            exit;

        case 'password':
            $cur = (string)($body['current'] ?? '');
            $next = (string)($body['next'] ?? '');
            if (!password_verify($cur, tq_password_hash())) tq_err(401, 'wrong', 'Wrong password');
            if (mb_strlen($next) < 10) tq_err(400, 'short', 'Use at least 10 characters.');
            if (!tq_write_password($next)) tq_err(500, 'server', 'Could not save');
            tq_audit('password_changed');
            tq_out(['ok' => true]);

        default:
            tq_err(404, 'missing', 'Unknown route');
    }
} catch (Throwable $e) {
    tq_log('api ' . $a . ': ' . $e->getMessage());
    tq_err(500, 'server', 'Something went wrong');
}
