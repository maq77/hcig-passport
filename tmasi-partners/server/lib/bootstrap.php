<?php
/*
 * TMASI Partner QR (spec 018): shared bootstrap.
 * On the host this folder is ~/tmasi-qr/lib (outside public_html); data lives in ~/tmasi-qr/data.
 * Locally the data folder comes from TMASI_QR_DATA (scripts/api.mjs sets server/.data).
 * PHP 8.1 syntax only (the host runs 8.1.34).
 */
declare(strict_types=1);

if (defined('TQ_BOOT')) { return; }
define('TQ_BOOT', 1);

define('TQ_LIB', __DIR__);
define('TQ_DATA', rtrim((string)(getenv('TMASI_QR_DATA') ?: dirname(__DIR__) . '/data'), '/\\'));
define('TQ_DB', TQ_DATA . '/qr.sqlite');
define('TQ_SECRETS', TQ_DATA . '/secrets.php');
define('TQ_WORKSPACE', 'tmasi');
define('TQ_SCHEMA', 1);

/* Approved 2026-11-22: number and message (spec FR-007). */
define('TQ_WA_PHONE', '38268939565');
define('TQ_MSG_LINE1', 'TMASI MEDICAL ASSISTANCE REQUEST');
define('TQ_SITE_URL', 'https://tmasi.net/');
define('TQ_COOKIE_DAYS', 90);

define('TQ_INKS', ['navy', 'teal', 'black']);
define('TQ_SHAPES', ['rounded', 'dots', 'square']);
define('TQ_STAGES', ['enquiry', 'contacted', 'quoted', 'booked', 'arrived', 'treated', 'closed']);
define('TQ_KINDS', ['hotel', 'operator', 'insurer', 'cruise', 'clinic', 'other']);

if (!is_dir(TQ_DATA)) { @mkdir(TQ_DATA, 0700, true); }

function tq_log(string $msg): void {
    @file_put_contents(TQ_DATA . '/error.log', gmdate('c') . ' ' . $msg . "\n", FILE_APPEND | LOCK_EX);
}

function tq_now(): string { return gmdate('Y-m-d\TH:i:s\Z'); }

/* Partner code: stored lowercase [a-z0-9-]{1,20}, shown upper case. */
function tq_code(string $raw): string {
    $c = strtolower(trim($raw));
    $c = (string)preg_replace('~[^a-z0-9-]~', '', $c);
    return substr($c, 0, 20);
}
function tq_code_ok(string $c): bool { return (bool)preg_match('~^[a-z0-9-]{1,20}$~', $c); }
function tq_show(string $c): string { return strtoupper($c); }

/* Salted, daily-rotating IP hash: lockout and unique counts without storing the IP. */
function tq_salt(): string {
    $f = TQ_DATA . '/salt.php';
    if (is_file($f)) { $s = include $f; if (is_string($s) && strlen($s) >= 32) return $s; }
    $s = bin2hex(random_bytes(32));
    @file_put_contents($f, "<?php\nreturn " . var_export($s, true) . ";\n", LOCK_EX);
    @chmod($f, 0600);
    return $s;
}
function tq_ip(): string { return (string)($_SERVER['REMOTE_ADDR'] ?? ''); }
function tq_ip_hash(): string { return hash('sha256', tq_salt() . '|' . gmdate('Y-m-d') . '|' . tq_ip()); }

function tq_https(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}

require_once TQ_LIB . '/db.php';
