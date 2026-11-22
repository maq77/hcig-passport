<?php
/* One admin login (his). Pattern of the tracking platform's mp_login() / mp_csrf(). */
declare(strict_types=1);

const TQ_LOCK_TRIES = 5;
const TQ_LOCK_SECONDS = 900;   // 15 minutes (approved words: "Too many tries. Try again in 15 minutes.")
const TQ_IDLE_SECONDS = 28800; // 8 hours

function tq_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $dir = TQ_DATA . '/sessions';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    session_save_path($dir);
    session_name('tmqr');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', (string)TQ_IDLE_SECONDS);
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/qr/',
        'secure' => tq_https(),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();
    if (!empty($_SESSION['ok']) && (time() - (int)($_SESSION['seen'] ?? 0)) > TQ_IDLE_SECONDS) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    if (!empty($_SESSION['ok'])) $_SESSION['seen'] = time();
}

function tq_logged_in(): bool { tq_session(); return !empty($_SESSION['ok']); }

function tq_csrf(): string {
    tq_session();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
    return (string)$_SESSION['csrf'];
}

function tq_csrf_ok(): bool {
    tq_session();
    $t = (string)($_SERVER['HTTP_X_CSRF'] ?? '');
    return $t !== '' && !empty($_SESSION['csrf']) && hash_equals((string)$_SESSION['csrf'], $t);
}

function tq_password_hash(): string {
    if (!is_file(TQ_SECRETS)) return '';
    $s = include TQ_SECRETS;
    return is_array($s) && isset($s['hash']) && is_string($s['hash']) ? $s['hash'] : '';
}

function tq_write_password(string $plain): bool {
    $hash = password_hash($plain, PASSWORD_BCRYPT, ['cost' => 12]);
    $body = "<?php\n// TMASI Partner QR admin password hash. Never commit. Written by set-password.php or the app.\nreturn " . var_export(['hash' => $hash, 'set_at' => tq_now()], true) . ";\n";
    $ok = @file_put_contents(TQ_SECRETS, $body, LOCK_EX) !== false;
    if ($ok) @chmod(TQ_SECRETS, 0600);
    return $ok;
}

function tq_locked(string $ipHash): bool {
    $st = tq_db()->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip_hash = ? AND ts > ?');
    $st->execute([$ipHash, time() - TQ_LOCK_SECONDS]);
    return (int)$st->fetchColumn() >= TQ_LOCK_TRIES;
}

/** @return string 'ok' | 'wrong' | 'locked' | 'unset' */
function tq_login(string $password): string {
    $ip = tq_ip_hash();
    $db = tq_db();
    $db->prepare('DELETE FROM login_attempts WHERE ts < ?')->execute([time() - 86400]);
    if (tq_locked($ip)) return 'locked';
    $hash = tq_password_hash();
    if ($hash === '') return 'unset';
    if ($password !== '' && password_verify($password, $hash)) {
        $db->prepare('DELETE FROM login_attempts WHERE ip_hash = ?')->execute([$ip]);
        tq_session();
        session_regenerate_id(true);
        $_SESSION = ['ok' => 1, 'seen' => time(), 'csrf' => bin2hex(random_bytes(24))];
        tq_audit('login');
        return 'ok';
    }
    $db->prepare('INSERT INTO login_attempts (ip_hash, ts) VALUES (?, ?)')->execute([$ip, time()]);
    return tq_locked($ip) ? 'locked' : 'wrong';
}

function tq_logout(): void {
    tq_session();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $p['path'], 'secure' => $p['secure'], 'httponly' => true, 'samesite' => 'Strict']);
    }
    session_destroy();
}
