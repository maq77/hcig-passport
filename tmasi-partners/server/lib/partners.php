<?php
/* Partners: same fields and lowercase codes as the tracking platform (medpark-dashboard/lib/partners.php). */
declare(strict_types=1);

function tq_partner_by_code(string $code): ?array {
    $st = tq_db()->prepare('SELECT * FROM partners WHERE workspace = ? AND code = ?');
    $st->execute([TQ_WORKSPACE, $code]);
    $r = $st->fetch();
    return $r ?: null;
}

function tq_partner_by_name(string $name): ?array {
    $needle = mb_strtolower(trim($name));
    if ($needle === '') return null;
    $st = tq_db()->prepare('SELECT * FROM partners WHERE workspace = ?');
    $st->execute([TQ_WORKSPACE]);
    foreach ($st as $r) {
        if (mb_strtolower(trim((string)$r['name'])) === $needle) return $r;
    }
    return null;
}

function tq_next_code(): string {
    $st = tq_db()->prepare("SELECT code FROM partners WHERE workspace = ? AND code GLOB 'p[0-9]*'");
    $st->execute([TQ_WORKSPACE]);
    $max = 0;
    foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $c) {
        if (preg_match('~^p(\d+)$~', (string)$c, $m)) $max = max($max, (int)$m[1]);
    }
    return 'p' . str_pad((string)($max + 1), 3, '0', STR_PAD_LEFT);
}

function tq_partner_public(array $p, array $counts = []): array {
    return [
        'code' => tq_show((string)$p['code']),
        'name' => (string)$p['name'],
        'active' => (bool)$p['active'],
        'ink' => (string)$p['ink'],
        'shape' => (string)$p['shape'],
        'created_at' => (string)$p['created_at'],
        'wa' => (int)($counts['wa'] ?? 0),
        'web' => (int)($counts['web'] ?? 0),
        'cases' => (int)($counts['cases'] ?? 0),
        'treated' => (int)($counts['treated'] ?? 0),
    ];
}

/** All partners with all-time counts, newest first. */
function tq_partners_list(string $q = ''): array {
    $db = tq_db();
    $sql = "SELECT p.*,
        (SELECT COUNT(*) FROM scans s WHERE s.partner_id = p.id AND s.is_bot = 0 AND s.result = 'ok' AND s.way = 'wa') AS wa,
        (SELECT COUNT(*) FROM scans s WHERE s.partner_id = p.id AND s.is_bot = 0 AND s.result = 'ok' AND s.way = 'web') AS web,
        (SELECT COUNT(*) FROM cases c WHERE c.partner_id = p.id) AS cases,
        (SELECT COUNT(*) FROM cases c WHERE c.partner_id = p.id AND c.stage = 'treated') AS treated
        FROM partners p WHERE p.workspace = ? ORDER BY p.id DESC";
    $st = $db->prepare($sql);
    $st->execute([TQ_WORKSPACE]);
    $out = [];
    $needle = mb_strtolower(trim($q));
    foreach ($st as $r) {
        if ($needle !== '' && mb_strpos(mb_strtolower((string)$r['name']), $needle) === false && strpos((string)$r['code'], $needle) === false) continue;
        $out[] = tq_partner_public($r, $r);
    }
    return $out;
}

/**
 * Create a partner, or return the existing one with the same name.
 * @return array{status:string, partner?:array, usedBy?:string}
 *   status: 'created' | 'existed' | 'clash' | 'invalid'
 */
function tq_partner_save(string $name, string $rawCode, string $ink, string $shape): array {
    $name = trim(preg_replace('~\s+~u', ' ', $name) ?? '');
    if ($name === '' || mb_strlen($name) > 80) return ['status' => 'invalid'];
    $ink = in_array($ink, TQ_INKS, true) ? $ink : 'navy';
    $shape = in_array($shape, TQ_SHAPES, true) ? $shape : 'rounded';
    $code = tq_code($rawCode);
    if ($rawCode !== '' && !tq_code_ok($code)) return ['status' => 'invalid'];

    $db = tq_db();
    $db->exec('BEGIN IMMEDIATE');
    try {
        $byName = tq_partner_by_name($name);
        if ($byName && ($code === '' || $code === $byName['code'])) {
            $db->prepare('UPDATE partners SET ink = ?, shape = ? WHERE id = ?')->execute([$ink, $shape, $byName['id']]);
            $db->exec('COMMIT');
            return ['status' => 'existed', 'partner' => tq_partner_by_code((string)$byName['code'])];
        }
        if ($code === '') $code = tq_next_code();
        $used = tq_partner_by_code($code);
        if ($used) { $db->exec('ROLLBACK'); return ['status' => 'clash', 'usedBy' => (string)$used['name'], 'code' => tq_show($code)]; }
        $db->prepare('INSERT INTO partners (workspace, code, name, ink, shape, created_at) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([TQ_WORKSPACE, $code, $name, $ink, $shape, tq_now()]);
        $db->exec('COMMIT');
        tq_audit('partner_created', tq_show($code) . ' ' . $name);
        return ['status' => 'created', 'partner' => tq_partner_by_code($code)];
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}

function tq_partner_style(string $code, string $ink, string $shape): ?array {
    $code = tq_code($code);
    if (!in_array($ink, TQ_INKS, true) || !in_array($shape, TQ_SHAPES, true)) return null;
    tq_db()->prepare('UPDATE partners SET ink = ?, shape = ? WHERE workspace = ? AND code = ?')->execute([$ink, $shape, TQ_WORKSPACE, $code]);
    return tq_partner_by_code($code);
}

function tq_partner_active(string $code, bool $active): ?array {
    $code = tq_code($code);
    tq_db()->prepare('UPDATE partners SET active = ? WHERE workspace = ? AND code = ?')->execute([$active ? 1 : 0, TQ_WORKSPACE, $code]);
    $p = tq_partner_by_code($code);
    if ($p) tq_audit($active ? 'partner_resumed' : 'partner_paused', tq_show($code));
    return $p;
}
