<?php
/*
 * Sofia hook (contracts/sofia-hook.md). Called from the live send.php Form 0 branch AFTER the mail is sent:
 *
 *   $tq = dirname(__DIR__) . '/tmasi-qr/lib/sofia.php';
 *   if (is_file($tq)) { try { require_once $tq; tmasi_qr_record_sofia($_POST, $_COOKIE); } catch (Throwable $e) {} }
 *
 * Never throws: the email and the "success" reply must not depend on it.
 */
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/cases.php';
require_once __DIR__ . '/scans.php';

/** Value of a "Key: value" line in Sofia's message, or ''. */
function tq_msg_line(string $msg, string $key): string {
    foreach (preg_split('~\R~u', $msg) ?: [] as $line) {
        if (stripos($line, $key . ':') === 0) return trim(substr($line, strlen($key) + 1));
    }
    return '';
}

function tmasi_qr_record_sofia(array $post, array $cookie): void {
    try {
        $msg = (string)($post['msg'] ?? '');
        $name = trim((string)($post['fname'] ?? '')) ?: tq_msg_line($msg, 'Patient full name');
        if ($name === '') return;
        $phone = trim((string)($post['mobile'] ?? '')) ?: tq_msg_line($msg, 'WhatsApp / phone');

        $ref = tq_code((string)($post['ref'] ?? ''));
        if (!tq_code_ok($ref)) $ref = tq_code((string)($cookie['tm_ref'] ?? ''));
        if (!tq_code_ok($ref)) $ref = tq_ref_in_text($msg);
        if ($ref !== '' && !tq_partner_by_code($ref)) $ref = '';

        $touched = array_map(fn($r) => $r[0], tq_refs_parse((string)($cookie['tm_refs'] ?? '')));

        tq_case_insert('sofia', $name, $phone, $ref, tq_msg_line($msg, 'Location'), tq_msg_line($msg, 'Assistance needed'), $touched);
    } catch (Throwable $e) {
        tq_log('sofia hook: ' . $e->getMessage());
    }
}
