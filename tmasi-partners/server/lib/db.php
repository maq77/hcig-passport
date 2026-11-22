<?php
/* SQLite through PDO. Same settings as the tracking platform's mp_db(): WAL, FULL sync, busy timeout. */
declare(strict_types=1);

function tq_db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $pdo = new PDO('sqlite:' . TQ_DB, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA journal_mode = WAL');
    $pdo->exec('PRAGMA busy_timeout = 4000');
    $pdo->exec('PRAGMA synchronous = FULL');
    $pdo->exec('PRAGMA foreign_keys = ON');
    @chmod(TQ_DB, 0600);
    $v = (int)$pdo->query('PRAGMA user_version')->fetchColumn();
    if ($v < TQ_SCHEMA) tq_migrate($pdo, $v);
    return $pdo;
}

function tq_migrate(PDO $db, int $from): void {
    $db->exec('BEGIN IMMEDIATE');
    try {
        if ($from < 1) {
            $db->exec("CREATE TABLE IF NOT EXISTS partners (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace TEXT NOT NULL DEFAULT 'tmasi',
                code TEXT NOT NULL,
                name TEXT NOT NULL,
                kind TEXT NOT NULL DEFAULT 'other',
                contact TEXT NOT NULL DEFAULT '',
                note TEXT NOT NULL DEFAULT '',
                landing TEXT NOT NULL DEFAULT '/',
                active INTEGER NOT NULL DEFAULT 1,
                ink TEXT NOT NULL DEFAULT 'navy',
                shape TEXT NOT NULL DEFAULT 'rounded',
                created_at TEXT NOT NULL,
                UNIQUE (workspace, code))");
            $db->exec("CREATE TABLE IF NOT EXISTS scans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace TEXT NOT NULL DEFAULT 'tmasi',
                partner_id INTEGER NULL REFERENCES partners(id) ON DELETE SET NULL,
                code TEXT NOT NULL,
                way TEXT NOT NULL,
                result TEXT NOT NULL,
                ts TEXT NOT NULL,
                day TEXT NOT NULL,
                device TEXT NOT NULL DEFAULT '',
                os TEXT NOT NULL DEFAULT '',
                browser TEXT NOT NULL DEFAULT '',
                in_app TEXT NOT NULL DEFAULT '',
                lang TEXT NOT NULL DEFAULT '',
                ip_hash TEXT NOT NULL DEFAULT '',
                is_bot INTEGER NOT NULL DEFAULT 0)");
            $db->exec('CREATE INDEX IF NOT EXISTS scans_partner ON scans (workspace, partner_id, ts)');
            $db->exec('CREATE INDEX IF NOT EXISTS scans_ts ON scans (workspace, ts)');
            $db->exec("CREATE TABLE IF NOT EXISTS cases (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                workspace TEXT NOT NULL DEFAULT 'tmasi',
                case_no TEXT NOT NULL,
                partner_id INTEGER NULL REFERENCES partners(id) ON DELETE SET NULL,
                source TEXT NOT NULL,
                client_name TEXT NOT NULL,
                client_phone TEXT NOT NULL DEFAULT '',
                location TEXT NOT NULL DEFAULT '',
                assistance TEXT NOT NULL DEFAULT '',
                touched TEXT NOT NULL DEFAULT '[]',
                stage TEXT NOT NULL DEFAULT 'enquiry',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                UNIQUE (workspace, case_no))");
            $db->exec('CREATE INDEX IF NOT EXISTS cases_partner ON cases (workspace, partner_id, created_at)');
            $db->exec("CREATE TABLE IF NOT EXISTS case_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
                ts TEXT NOT NULL,
                from_stage TEXT NOT NULL,
                to_stage TEXT NOT NULL)");
            $db->exec("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
            $db->exec("CREATE TABLE IF NOT EXISTS login_attempts (ip_hash TEXT NOT NULL, ts INTEGER NOT NULL)");
            $db->exec('CREATE INDEX IF NOT EXISTS login_ip ON login_attempts (ip_hash, ts)');
            $db->exec("CREATE TABLE IF NOT EXISTS audit_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ts TEXT NOT NULL,
                action TEXT NOT NULL,
                detail TEXT NOT NULL DEFAULT '')");
            $ins = $db->prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
            $ins->execute(['wa_phone', TQ_WA_PHONE]);
            $ins->execute(['msg_line1', TQ_MSG_LINE1]);
            $ins->execute(['site_url', TQ_SITE_URL]);
        }
        $db->exec('PRAGMA user_version = ' . TQ_SCHEMA);
        $db->exec('COMMIT');
    } catch (Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}

function tq_setting(string $key, string $fallback): string {
    try {
        $st = tq_db()->prepare('SELECT value FROM settings WHERE key = ?');
        $st->execute([$key]);
        $v = $st->fetchColumn();
        return is_string($v) && $v !== '' ? $v : $fallback;
    } catch (Throwable $e) { return $fallback; }
}

function tq_audit(string $action, string $detail = ''): void {
    try {
        tq_db()->prepare('INSERT INTO audit_log (ts, action, detail) VALUES (?, ?, ?)')
            ->execute([tq_now(), $action, mb_substr($detail, 0, 500)]);
    } catch (Throwable $e) { tq_log('audit: ' . $e->getMessage()); }
}
