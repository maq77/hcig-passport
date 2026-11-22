<?php
/* Scans: one row per opening of a partner link. Robots and HEAD requests are kept but never counted. */
declare(strict_types=1);

require_once __DIR__ . '/ua.php';

function tq_scan_record(?array $partner, string $code, string $way, string $result): void {
    $ua = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    $info = tq_ua($ua);
    $ts = tq_now();
    tq_db()->prepare('INSERT INTO scans (workspace, partner_id, code, way, result, ts, day, device, os, browser, in_app, lang, ip_hash, is_bot)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([
            TQ_WORKSPACE, $partner ? (int)$partner['id'] : null, substr($code, 0, 20), $way, $result, $ts, substr($ts, 0, 10),
            $info['device'], $info['os'], $info['browser'], tq_in_app($ua), tq_lang(), tq_ip_hash(), tq_is_bot($ua, $method) ? 1 : 0,
        ]);
}

/** Recent human scans of known partners, newest first (Cases screen: match a message that lost its REF line). */
function tq_recent_scans(int $hours = 6, int $limit = 20): array {
    $since = gmdate('Y-m-d\TH:i:s\Z', time() - max(1, min(168, $hours)) * 3600);
    $st = tq_db()->prepare("SELECT s.code, s.way, s.device, s.os, s.in_app, s.ts, p.name
        FROM scans s JOIN partners p ON p.id = s.partner_id
        WHERE s.workspace = ? AND s.is_bot = 0 AND s.result = 'ok' AND s.ts >= ? ORDER BY s.ts DESC LIMIT " . max(1, min(100, $limit)));
    $st->execute([TQ_WORKSPACE, $since]);
    $out = [];
    foreach ($st as $r) {
        $out[] = ['code' => tq_show((string)$r['code']), 'name' => (string)$r['name'], 'way' => (string)$r['way'],
            'device' => (string)$r['device'], 'os' => (string)$r['os'], 'ts' => (string)$r['ts']];
    }
    return $out;
}

/* ---- Partner cookies (research R5): tm_ref = latest code, tm_refs = up to 5 "code.yyyymmdd" ---- */

function tq_cookie_domain(): string {
    $host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    $host = preg_replace('~:\d+$~', '', $host) ?? '';
    return ($host === 'tmasi.net' || substr($host, -10) === '.tmasi.net') ? 'tmasi.net' : '';
}

/** @return list<array{0:string,1:string}> [code, yyyymmdd] */
function tq_refs_parse(string $raw): array {
    $out = [];
    foreach (explode(',', $raw) as $part) {
        if (preg_match('~^([a-z0-9-]{1,20})\.(\d{8})$~', trim($part), $m)) $out[] = [$m[1], $m[2]];
    }
    return array_slice($out, -5);
}

function tq_set_ref_cookies(string $code): void {
    $refs = array_values(array_filter(tq_refs_parse((string)($_COOKIE['tm_refs'] ?? '')), fn($r) => $r[0] !== $code));
    $refs[] = [$code, gmdate('Ymd')];
    $refs = array_slice($refs, -5);
    $opts = ['expires' => time() + TQ_COOKIE_DAYS * 86400, 'path' => '/', 'secure' => tq_https(), 'httponly' => false, 'samesite' => 'Lax'];
    $dom = tq_cookie_domain();
    if ($dom !== '') $opts['domain'] = $dom;
    setcookie('tm_ref', $code, $opts);
    setcookie('tm_refs', implode(',', array_map(fn($r) => $r[0] . '.' . $r[1], $refs)), $opts);
}
