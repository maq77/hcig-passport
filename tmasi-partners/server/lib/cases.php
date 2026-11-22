<?php
/* Cases: one client. Credited to the partner whose code came with the conversion (spec FR-019). */
declare(strict_types=1);

require_once __DIR__ . '/partners.php';

/** Find "REF: P001" (also "REF P001", "ref:p001", "REF#P001") in a pasted message. */
function tq_ref_in_text(string $text): string {
    if (preg_match('~REF[\s:#-]*([A-Za-z0-9-]{2,20})~i', $text, $m)) return tq_code($m[1]);
    return '';
}

function tq_next_case_no(): string {
    $st = tq_db()->prepare("SELECT case_no FROM cases WHERE workspace = ? ORDER BY id DESC LIMIT 1");
    $st->execute([TQ_WORKSPACE]);
    $last = (string)($st->fetchColumn() ?: 'TM-0000');
    $n = preg_match('~(\d+)$~', $last, $m) ? (int)$m[1] + 1 : 1;
    return 'TM-' . str_pad((string)$n, 4, '0', STR_PAD_LEFT);
}

function tq_case_public(array $c): array {
    return [
        'case_no' => (string)$c['case_no'],
        'name' => (string)$c['client_name'],
        'phone' => (string)$c['client_phone'],
        'partner' => isset($c['pcode']) && $c['pcode'] !== null ? tq_show((string)$c['pcode']) : '',
        'partner_name' => (string)($c['pname'] ?? ''),
        'source' => (string)$c['source'],
        'stage' => (string)$c['stage'],
        'location' => (string)$c['location'],
        'assistance' => (string)$c['assistance'],
        'touched' => array_map('tq_show', json_decode((string)$c['touched'], true) ?: []),
        'created_at' => (string)$c['created_at'],
        'updated_at' => (string)$c['updated_at'],
    ];
}

function tq_cases_list(int $limit = 500): array {
    $st = tq_db()->prepare('SELECT c.*, p.code AS pcode, p.name AS pname FROM cases c LEFT JOIN partners p ON p.id = c.partner_id
        WHERE c.workspace = ? ORDER BY c.id DESC LIMIT ' . max(1, min(2000, $limit)));
    $st->execute([TQ_WORKSPACE]);
    return array_map('tq_case_public', $st->fetchAll());
}

function tq_case_get(string $caseNo): ?array {
    $st = tq_db()->prepare('SELECT c.*, p.code AS pcode, p.name AS pname FROM cases c LEFT JOIN partners p ON p.id = c.partner_id
        WHERE c.workspace = ? AND c.case_no = ?');
    $st->execute([TQ_WORKSPACE, $caseNo]);
    $r = $st->fetch();
    return $r ? tq_case_public($r) : null;
}

/**
 * Insert a case. $partnerCode may be '' (Direct). Unknown codes are recorded as Direct.
 * @param list<string> $touched other partner codes the client touched (lowercase)
 */
function tq_case_insert(string $source, string $name, string $phone, string $partnerCode, string $location = '', string $assistance = '', array $touched = []): ?array {
    $name = trim($name);
    if ($name === '') return null;
    $partner = $partnerCode !== '' ? tq_partner_by_code(tq_code($partnerCode)) : null;
    $touched = array_values(array_unique(array_filter(array_map('tq_code', $touched), fn($c) => tq_code_ok($c) && (!$partner || $c !== $partner['code']))));
    $db = tq_db();
    $db->exec('BEGIN IMMEDIATE');
    try {
        $no = tq_next_case_no();
        $now = tq_now();
        $db->prepare('INSERT INTO cases (workspace, case_no, partner_id, source, client_name, client_phone, location, assistance, touched, stage, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([TQ_WORKSPACE, $no, $partner ? (int)$partner['id'] : null, $source, mb_substr($name, 0, 120), mb_substr(trim($phone), 0, 40),
                mb_substr(trim($location), 0, 160), mb_substr(trim($assistance), 0, 160), json_encode($touched), 'enquiry', $now, $now]);
        $db->exec('COMMIT');
        tq_audit('case_created', $no . ' ' . $source . ($partner ? ' ' . tq_show((string)$partner['code']) : ' direct'));
        return tq_case_get($no);
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}

function tq_case_stage(string $caseNo, string $stage): ?array {
    if (!in_array($stage, TQ_STAGES, true)) return null;
    $db = tq_db();
    $st = $db->prepare('SELECT id, stage FROM cases WHERE workspace = ? AND case_no = ?');
    $st->execute([TQ_WORKSPACE, $caseNo]);
    $c = $st->fetch();
    if (!$c) return null;
    if ($c['stage'] !== $stage) {
        $now = tq_now();
        $db->prepare('UPDATE cases SET stage = ?, updated_at = ? WHERE id = ?')->execute([$stage, $now, $c['id']]);
        $db->prepare('INSERT INTO case_events (case_id, ts, from_stage, to_stage) VALUES (?, ?, ?, ?)')->execute([$c['id'], $now, $c['stage'], $stage]);
        tq_audit('case_stage', $caseNo . ' ' . $c['stage'] . ' > ' . $stage);
    }
    return tq_case_get($caseNo);
}
