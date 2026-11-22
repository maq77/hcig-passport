<?php
/* Overview numbers (board B Overview, taken from C): totals, scans per day, latest activity, ranking. */
declare(strict_types=1);

function tq_overview(int $days = 30): array {
    $days = max(7, min(365, $days));
    $db = tq_db();
    $since = gmdate('Y-m-d', time() - ($days - 1) * 86400);
    $sinceTs = $since . 'T00:00:00Z';
    $w = TQ_WORKSPACE;

    $q = function (string $sql, array $args) use ($db) { $st = $db->prepare($sql); $st->execute($args); return $st; };

    $wa = (int)$q("SELECT COUNT(*) FROM scans WHERE workspace = ? AND is_bot = 0 AND result = 'ok' AND partner_id IS NOT NULL AND way = 'wa' AND day >= ?", [$w, $since])->fetchColumn();
    $web = (int)$q("SELECT COUNT(*) FROM scans WHERE workspace = ? AND is_bot = 0 AND result = 'ok' AND partner_id IS NOT NULL AND way = 'web' AND day >= ?", [$w, $since])->fetchColumn();
    $sofia = (int)$q("SELECT COUNT(*) FROM cases WHERE workspace = ? AND source = 'sofia' AND created_at >= ?", [$w, $sinceTs])->fetchColumn();
    $cases = (int)$q("SELECT COUNT(*) FROM cases WHERE workspace = ? AND created_at >= ?", [$w, $sinceTs])->fetchColumn();
    $treated = (int)$q("SELECT COUNT(*) FROM cases WHERE workspace = ? AND stage = 'treated' AND created_at >= ?", [$w, $sinceTs])->fetchColumn();

    $byDay = [];
    foreach ($q("SELECT day, way, COUNT(*) n FROM scans WHERE workspace = ? AND is_bot = 0 AND result = 'ok' AND partner_id IS NOT NULL AND day >= ? GROUP BY day, way", [$w, $since]) as $r) {
        $byDay[$r['day']][$r['way']] = (int)$r['n'];
    }
    $series = [];
    for ($i = $days - 1; $i >= 0; $i--) {
        $d = gmdate('Y-m-d', time() - $i * 86400);
        $series[] = ['day' => $d, 'wa' => $byDay[$d]['wa'] ?? 0, 'web' => $byDay[$d]['web'] ?? 0];
    }

    $feed = [];
    foreach ($q("SELECT s.code, s.way, s.device, s.ts FROM scans s WHERE s.workspace = ? AND s.is_bot = 0 AND s.result = 'ok' AND s.partner_id IS NOT NULL ORDER BY s.ts DESC LIMIT 8", [$w]) as $r) {
        $feed[] = ['type' => 'scan', 'title' => 'Scan · ' . tq_show($r['code']), 'sub' => $r['device'] . ' · ' . ($r['way'] === 'web' ? 'website' : 'WhatsApp'), 'way' => $r['way'], 'ts' => $r['ts']];
    }
    foreach ($q("SELECT c.case_no, c.source, c.stage, c.created_at, p.code FROM cases c LEFT JOIN partners p ON p.id = c.partner_id WHERE c.workspace = ? ORDER BY c.id DESC LIMIT 8", [$w]) as $r) {
        $feed[] = ['type' => 'case', 'title' => ($r['source'] === 'sofia' ? 'Sofia case · ' : 'Case · ') . $r['case_no'], 'sub' => ($r['code'] ? tq_show($r['code']) : 'Direct') . ' · ' . ucfirst($r['stage']), 'ts' => $r['created_at']];
    }
    foreach ($q("SELECT e.ts, e.to_stage, c.case_no, p.code FROM case_events e JOIN cases c ON c.id = e.case_id LEFT JOIN partners p ON p.id = c.partner_id WHERE c.workspace = ? ORDER BY e.id DESC LIMIT 8", [$w]) as $r) {
        $feed[] = ['type' => 'stage', 'title' => $r['case_no'] . ' moved to ' . ucfirst($r['to_stage']), 'sub' => $r['code'] ? tq_show($r['code']) : 'Direct', 'ts' => $r['ts']];
    }
    usort($feed, fn($a, $b) => strcmp($b['ts'], $a['ts']));
    $feed = array_slice($feed, 0, 8);

    $ranking = [];
    $st = $q("SELECT p.id, p.code, p.name, p.active,
        (SELECT COUNT(*) FROM scans s WHERE s.partner_id = p.id AND s.is_bot = 0 AND s.result = 'ok' AND s.way = 'wa' AND s.day >= ?) wa,
        (SELECT COUNT(*) FROM scans s WHERE s.partner_id = p.id AND s.is_bot = 0 AND s.result = 'ok' AND s.way = 'web' AND s.day >= ?) web,
        (SELECT COUNT(*) FROM cases c WHERE c.partner_id = p.id AND c.created_at >= ?) cases,
        (SELECT COUNT(*) FROM cases c WHERE c.partner_id = p.id AND c.stage = 'treated' AND c.created_at >= ?) treated
        FROM partners p WHERE p.workspace = ?", [$since, $since, $sinceTs, $sinceTs, $w]);
    foreach ($st as $r) {
        $scans = (int)$r['wa'] + (int)$r['web'];
        $ranking[] = ['code' => tq_show($r['code']), 'name' => $r['name'], 'active' => (bool)$r['active'], 'wa' => (int)$r['wa'], 'web' => (int)$r['web'],
            'cases' => (int)$r['cases'], 'treated' => (int)$r['treated'], 'conv' => $scans ? round((int)$r['cases'] / $scans * 100, 1) : 0.0];
    }
    usort($ranking, fn($a, $b) => ($b['cases'] <=> $a['cases']) ?: (($b['wa'] + $b['web']) <=> ($a['wa'] + $a['web'])));

    return ['days' => $days, 'totals' => compact('wa', 'web', 'sofia', 'cases', 'treated'), 'series' => $series, 'feed' => $feed, 'ranking' => $ranking];
}

/** CSV export with formula-injection guard. */
function tq_export_csv(string $type): string {
    $db = tq_db();
    if ($type === 'partners') {
        $head = ['code', 'name', 'active', 'colour', 'shape', 'whatsapp_scans', 'website_scans', 'cases', 'treated', 'created_at'];
        $rows = array_map(fn($p) => [$p['code'], $p['name'], $p['active'] ? 'yes' : 'no', $p['ink'], $p['shape'], $p['wa'], $p['web'], $p['cases'], $p['treated'], $p['created_at']], tq_partners_list());
    } elseif ($type === 'scans') {
        $head = ['ts', 'code', 'way', 'result', 'device', 'os', 'browser', 'in_app', 'lang', 'bot'];
        $st = $db->prepare('SELECT ts, code, way, result, device, os, browser, in_app, lang, is_bot FROM scans WHERE workspace = ? ORDER BY id DESC LIMIT 50000');
        $st->execute([TQ_WORKSPACE]);
        $rows = array_map(fn($r) => [$r['ts'], tq_show($r['code']), $r['way'], $r['result'], $r['device'], $r['os'], $r['browser'], $r['in_app'], $r['lang'], $r['is_bot'] ? 'yes' : 'no'], $st->fetchAll());
    } else {
        $head = ['case_no', 'client_name', 'phone', 'partner', 'source', 'stage', 'location', 'assistance', 'partners_touched', 'created_at', 'updated_at'];
        $rows = array_map(fn($c) => [$c['case_no'], $c['name'], $c['phone'], $c['partner'] ?: 'Direct', $c['source'], $c['stage'], $c['location'], $c['assistance'], implode(' ', $c['touched']), $c['created_at'], $c['updated_at']], tq_cases_list(2000));
    }
    $fh = fopen('php://temp', 'w+');
    fwrite($fh, "\xEF\xBB\xBF");
    fputcsv($fh, $head);
    foreach ($rows as $row) {
        fputcsv($fh, array_map(function ($v) { $v = (string)$v; return preg_match('~^[=+\-@\t\r]~', $v) ? "'" . $v : $v; }, $row));
    }
    rewind($fh);
    return (string)stream_get_contents($fh);
}
