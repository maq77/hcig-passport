<?php
/* ==========================================================================
   MedPark performance dashboard, bootstrap.
   Config, storage, auth and shared helpers.

   Secrets live OUTSIDE the web root in ~/dashboard-data/secrets.php and are
   never sent to the browser. Storage is SQLite in the same directory, so
   nothing has to be created by hand in cPanel.
   ========================================================================== */
declare(strict_types=1);

/* lib -> dashboard -> public_html -> home. Works from the web and from cron. */
define('MP_DATA_DIR', dirname(__DIR__, 3) . '/dashboard-data');
define('MP_SECRETS',  MP_DATA_DIR . '/secrets.php');
define('MP_DB',       MP_DATA_DIR . '/metrics.sqlite');
define('MP_VERSION',  '1.1');
/* Bump this whenever mp_install() changes, so the schema is reapplied once. */
define('MP_SCHEMA',   '9');   /* 6 = multi-site; 7 = the partner registry.
                                  Bump this whenever a table or column is added:
                                  mp_install() only runs when the stamp changes, so a
                                  new table silently never appears on an existing
                                  install otherwise. */

if (!is_dir(MP_DATA_DIR)) { @mkdir(MP_DATA_DIR, 0700, true); }

/* ---------- settings ------------------------------------------------------
   Every credential the dashboard can use. Blank means "not connected yet".
   The interface says so plainly rather than showing an empty panel. */
function mp_default_settings(): array {
    return array(
        'admin_user'         => 'admin',
        'admin_hash'         => '',

        /* Private owner (super-admin) login. Set ONLY from the command line,
           by tools/set-owner.php, never from any web page, so it cannot be
           discovered, edited or removed through the dashboard interface. Blank
           means not set up yet. The normal settings form (index.php) saves a
           fixed whitelist that does not include these keys, so the day-to-day
           admin can neither see nor overwrite them. */
        'owner_user'         => '',
        'owner_hash'         => '',
        'site_url'           => 'https://www.medparkhospitals.com',
        'brand_name'         => 'MedPark Health Group',

        'ga4_property_id'    => '',
        'ga4_measurement_id' => 'G-QSK7TQV4S0',
        'google_sa_json'     => '',
        'gsc_site_url'       => 'https://www.medparkhospitals.com/',
        'gbp_account_id'     => '',
        'gbp_location_ids'   => '',
        'psi_api_key'        => '',

        /* MaxMind GeoLite2, for country and city on our own traffic.
           Free account. The database is downloaded by tools/geoip-update.sh
           and read locally, so no address ever leaves this server. */
        'maxmind_account'    => '',
        'maxmind_key'        => '',

        'semrush_api_key'    => '',
        'semrush_database'   => 'eg',
        'yandex_counter_id'  => '110789001',
        'yandex_oauth_token' => '',

        /* First-party analytics. On by default: the cookieless tier needs
           no permission from anyone and is the foundation everything else
           is measured against. */
        'analytics_on'       => '1',
        /* Raw rows are pruned past this; the daily rollups are kept for
           good, so long comparisons survive the pruning. */
        'analytics_retain'   => '730',
        /* The consent banner is visible copy and waits for approval.
           Off means the site runs cookieless, which is the default tier. */
        'consent_banner_on'  => '0',

        'kpi_targets'        => '{}',
        'report_email_on'    => '0',
        /* Findings, glossary and source table in the exported report.
           Off until there is real data behind them. */
        'report_sections'    => '0',
        'alerts_on'          => '0',
        'alert_threshold'    => '25',
        'share_token'        => '',
        'primary_market'     => 'Hurghada, Sahl Hasheesh, El Gouna, Makadi Bay, Safaga, El Quseir, Marsa Alam',
        'competitor_sites'   => "royalhospital-hurghada.com\nnilehospital.com",
        'competitors'        => "Royal Hospital Hurghada\nNile Hospital Hurghada\nAseel Medical Center\nHurghada Medical Center",
        'heat_pages'         => "/\n/emergency-urgent-care/\n/services/\n/contact-us/\n/de/\n/pl/",
        'anthropic_api_key'  => '',
        /* Engines whose API actually searches the web while answering, so an
           AI visibility check can be run without a person. Everything else
           on that page stays a manual check. See lib/aicheck.php. */
        'perplexity_api_key' => '',
        'gemini_api_key'     => '',
        'chat_enabled'       => '1',
        'chat_model'         => 'claude-sonnet-5',
        'staff_email'        => 'info@medparkhospitals.com',
        /* One per line: listing name | write-a-review link, taken from that
           listing's Business Profile. Never guessed: a wrong link sends a
           patient to review the wrong hospital. */
        'review_links'       => '',
        'staff_alert_email'  => '',
        'chat_whatsapp'      => '201222710888',
        'chat_phone'         => '+201222710888',

        'ai_prompts'         => "Which hospitals are in Hurghada?\nBest hospital in Hurghada for tourists\nEmergency doctor Hurghada at night\nKrankenhaus Hurghada Notfall\nSzpital Hurghada dla turystow\nWhere to see a doctor in Sahl Hasheesh\nDental clinic Hurghada for travellers\nDoes travel insurance work in Hurghada hospitals",
        'ai_brand_terms'     => 'MedPark, Med Park, MedPark Hospitals, MedPark Health Hub',
        'ai_competitors'     => 'Royal Hospital, Nile Hospital, Aseel Medical, Hurghada Medical Center',
    );
}

function mp_settings(bool $reload = false): array {
    static $cache = null;
    if ($cache !== null && !$reload) return $cache;
    $saved = is_file(MP_SECRETS) ? (include MP_SECRETS) : array();
    if (!is_array($saved)) $saved = array();
    $cache = array_merge(mp_default_settings(), $saved);
    return $cache;
}

/* A setting, for the property currently selected.

   Some settings belong to a property (its GA4 id, its competitors, its target
   keywords) and some belong to the installation (the login, the API keys we
   pay for). Only the first kind can be overridden per site, and the list lives
   in mp_site_scoped_keys(). Everything reading mp_get() therefore became
   per-site without a single call site changing, which is the same trick the
   metric accessors use. */
function mp_get(string $key, string $default = ''): string {
    $s = mp_settings();
    $global = isset($s[$key]) ? (string)$s[$key] : $default;
    if (!function_exists('mp_site_override')) return $global;
    $own = mp_site_override($key);
    return $own !== null ? $own : $global;
}

function mp_save_settings(array $patch): bool {
    $next = array_merge(mp_settings(), $patch);
    $body = "<?php\n/* Written by the dashboard. Contains credentials.\n"
          . "   Never move this inside public_html and never commit it. */\n"
          . "return " . var_export($next, true) . ";\n";
    $ok = @file_put_contents(MP_SECRETS, $body, LOCK_EX) !== false;
    if ($ok) { @chmod(MP_SECRETS, 0600); mp_settings(true); }
    return $ok;
}

/* ---------- storage ------------------------------------------------------- */
function mp_db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $fresh = !is_file(MP_DB);
    $pdo = new PDO('sqlite:' . MP_DB, null, null, array(
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ));
    $pdo->exec('PRAGMA journal_mode = WAL');
    $pdo->exec('PRAGMA busy_timeout = 4000');
    /* FULL rather than NORMAL. With WAL, NORMAL can lose the last commit on a
       power cut; FULL cannot. Writes here are one batched transaction every
       five minutes, so the throughput cost is not measurable and the
       durability is worth having on a shared host we do not control. */
    $pdo->exec('PRAGMA synchronous = FULL');

    /* Schema installation used to run on every single request: six CREATE
       TABLE IF NOT EXISTS statements per page load and per beacon. Harmless at
       low volume, wasteful on a shared server under load. A version marker in
       a stamp file means the DDL runs once per deploy instead. */
    $stamp = MP_DATA_DIR . '/.schema-' . MP_SCHEMA;
    if ($fresh || !is_file($stamp)) {
        mp_install($pdo);
        /* Existing databases predate the site column on the older tables. The
           migration is idempotent and aborts without changing anything if a
           row count does not match. See lib/migrate.php. */
        $migrated = true;
        if (function_exists('mp_migrate')) {
            $log = mp_migrate($pdo, mp_site_default_key());
            @file_put_contents(MP_DATA_DIR . '/migration-' . MP_SCHEMA . '.log',
                               gmdate('c') . "
" . implode("
", $log) . "
");
            /* A migration that could not run must be retried on the next
               request, not recorded as done. Stamping regardless would have
               left the database half-converted and silent about it. */
            foreach ($log as $line) {
                if (strpos($line, 'ROLLED BACK') === 0 || strpos($line, 'snapshot FAILED') === 0) {
                    $migrated = false;
                }
            }
        }
        if ($migrated) {
            if (function_exists('mp_sites_bootstrap')) mp_sites_bootstrap();
            @file_put_contents($stamp, gmdate('c'));
            @chmod($stamp, 0600);
        }
    }
    if ($fresh) @chmod(MP_DB, 0600);
    return $pdo;
}

function mp_install(PDO $db): void {
    /* One long table for every number, from every source. Keeping the shape
       generic means a new connector needs no schema change, and the group
       version can reuse this table with a site column added. */
    $db->exec("CREATE TABLE IF NOT EXISTS metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        day TEXT NOT NULL,
        source TEXT NOT NULL,
        metric TEXT NOT NULL,
        dim TEXT NOT NULL DEFAULT '',
        dim2 TEXT NOT NULL DEFAULT '',
        value REAL NOT NULL DEFAULT 0,
        UNIQUE(site, day, source, metric, dim, dim2)
    )");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_metrics_day ON metrics(site, day)");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_metrics_lookup ON metrics(site, source, metric, day)");

    $db->exec("CREATE TABLE IF NOT EXISTS ai_checks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        checked_at TEXT NOT NULL,
        engine TEXT NOT NULL,
        prompt TEXT NOT NULL,
        mentioned INTEGER NOT NULL DEFAULT 0,
        rank_position INTEGER,
        cited_url TEXT DEFAULT '',
        competitors TEXT DEFAULT '',
        notes TEXT DEFAULT ''
    )");

    $db->exec("CREATE TABLE IF NOT EXISTS issues (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        found_at TEXT NOT NULL,
        severity TEXT NOT NULL,
        area TEXT NOT NULL,
        title TEXT NOT NULL,
        detail TEXT NOT NULL DEFAULT '',
        advice TEXT NOT NULL DEFAULT '',
        fingerprint TEXT NOT NULL DEFAULT '',
        resolved INTEGER NOT NULL DEFAULT 0
    )");
    $db->exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_issue_fp ON issues(site, fingerprint)");

    /* ---- assistant ----------------------------------------------------
       One row per conversation, one per message, one per captured lead.
       Kept in the same database as the metrics so the chatbot can be reported
       next to calls and WhatsApp rather than in a separate silo. */
    $db->exec("CREATE TABLE IF NOT EXISTS chat_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        sid TEXT NOT NULL UNIQUE,
        started_at TEXT NOT NULL,
        last_at TEXT NOT NULL,
        lang TEXT NOT NULL DEFAULT 'en',
        entry_page TEXT NOT NULL DEFAULT '',
        device TEXT NOT NULL DEFAULT '',
        country TEXT NOT NULL DEFAULT '',
        messages INTEGER NOT NULL DEFAULT 0,
        outcome TEXT NOT NULL DEFAULT 'open',
        emergency INTEGER NOT NULL DEFAULT 0,
        engine TEXT NOT NULL DEFAULT 'scripted',
        handed_to_whatsapp INTEGER NOT NULL DEFAULT 0
    )");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_chat_started ON chat_sessions(started_at)");

    $db->exec("CREATE TABLE IF NOT EXISTS chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        sid TEXT NOT NULL,
        at TEXT NOT NULL,
        role TEXT NOT NULL,
        text TEXT NOT NULL,
        intent TEXT NOT NULL DEFAULT ''
    )");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_chat_msg_sid ON chat_messages(sid, id)");

    $db->exec("CREATE TABLE IF NOT EXISTS chat_leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        sid TEXT NOT NULL,
        created_at TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'appointment',
        name TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        lang TEXT NOT NULL DEFAULT 'en',
        branch TEXT NOT NULL DEFAULT '',
        service TEXT NOT NULL DEFAULT '',
        preferred_time TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        urgency TEXT NOT NULL DEFAULT 'routine',
        status TEXT NOT NULL DEFAULT 'new',
        notified INTEGER NOT NULL DEFAULT 0
    )");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_chat_lead_created ON chat_leads(created_at)");

    /* ---- behaviour -----------------------------------------------------
       Clicks are stored pre-binned into a 20x20 grid per page, not as raw
       coordinates, and the browser sends one batched beacon per visit rather
       than a request per click. That keeps the whole feature to roughly one
       extra request per session on a shared server. */
    $db->exec("CREATE TABLE IF NOT EXISTS heat_clicks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        day TEXT NOT NULL,
        page TEXT NOT NULL,
        device TEXT NOT NULL DEFAULT '',
        gx INTEGER NOT NULL,
        gy INTEGER NOT NULL,
        hits INTEGER NOT NULL DEFAULT 0,
        UNIQUE(site, day, page, device, gx, gy)
    )");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_heat_page ON heat_clicks(site, page, day)");

    $db->exec("CREATE TABLE IF NOT EXISTS heat_scroll (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        day TEXT NOT NULL,
        page TEXT NOT NULL,
        device TEXT NOT NULL DEFAULT '',
        bucket INTEGER NOT NULL,
        hits INTEGER NOT NULL DEFAULT 0,
        UNIQUE(site, day, page, device, bucket)
    )");

    /* What was clicked, by label, which is more actionable than coordinates. */
    $db->exec("CREATE TABLE IF NOT EXISTS heat_targets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        day TEXT NOT NULL,
        page TEXT NOT NULL,
        label TEXT NOT NULL,
        hits INTEGER NOT NULL DEFAULT 0,
        UNIQUE(site, day, page, label)
    )");

    /* Hour-by-weekday activity, for the when-do-people-need-us heatmap. */
    $db->exec("CREATE TABLE IF NOT EXISTS heat_hours (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        day TEXT NOT NULL,
        dow INTEGER NOT NULL,
        hour INTEGER NOT NULL,
        kind TEXT NOT NULL DEFAULT 'visit',
        hits INTEGER NOT NULL DEFAULT 0,
        UNIQUE(site, day, dow, hour, kind)
    )");

    /* The keywords we are deliberately trying to rank for, as opposed to the
       ones we happen to rank for. Position comes from Search Console daily;
       this table only holds the intent and the target. */
    $db->exec("CREATE TABLE IF NOT EXISTS kw_targets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        term TEXT NOT NULL,
        lang TEXT NOT NULL DEFAULT 'en',
        target_pos INTEGER NOT NULL DEFAULT 1,
        landing TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        added_at TEXT NOT NULL,
        UNIQUE(site, term, lang)
    )");

    /* Keyword ideas gathered from free sources, kept so trends are visible. */
    $db->exec("CREATE TABLE IF NOT EXISTS keywords (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        seen_at TEXT NOT NULL,
        term TEXT NOT NULL,
        seed TEXT NOT NULL DEFAULT '',
        lang TEXT NOT NULL DEFAULT 'en',
        source TEXT NOT NULL DEFAULT 'suggest',
        UNIQUE(site, term, lang)
    )");
    $db->exec("CREATE INDEX IF NOT EXISTS idx_kw_lang ON keywords(site, lang, seen_at)");

    /* Simple per-IP throttle for the public endpoint. */
    $db->exec("CREATE TABLE IF NOT EXISTS chat_throttle (
        ip TEXT PRIMARY KEY,
        window_start INTEGER NOT NULL,
        hits INTEGER NOT NULL DEFAULT 0
    )");

    $db->exec("CREATE TABLE IF NOT EXISTS runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        site TEXT NOT NULL DEFAULT '',
        ran_at TEXT NOT NULL,
        source TEXT NOT NULL,
        status TEXT NOT NULL,
        message TEXT NOT NULL DEFAULT ''
    )");

    /* The site registry. Everything above is per property; this is the list
       of properties. See lib/sites.php. */
    if (function_exists('mp_sites_install')) mp_sites_install($db);
    /* Partners: who sends patients. A registry plus one extra column on
       chat_leads. See lib/partners.php. */
    if (function_exists('mp_partners_install')) mp_partners_install($db);
    /* Alerts: the failures nobody reports. See lib/alerts.php. */
    if (function_exists('mp_alerts_install')) mp_alerts_install($db);
    /* Satisfaction: reply time, ratings, what people ask. See lib/satisfaction.php. */
    if (function_exists('mp_satisfaction_install')) mp_satisfaction_install($db);

    /* Our own analytics keeps its tables in the same database, so traffic can
       be reported next to calls and search rather than in a separate silo. */
    if (function_exists('mpa_install')) mpa_install($db);
}

/* ---------------------------------------------------------------------------
   Reading and writing numbers.

   Every one of these is scoped to the current property. That single decision
   is what made seventeen existing views multi-tenant without editing any of
   them: a page still calls mp_sum('ga4','sessions',...) and now gets the
   sessions of whichever site is selected. Pass $site explicitly only where the
   caller genuinely means another property, such as the group roll-up.
   ------------------------------------------------------------------------ */
/* Bind the current property, but only when the statement actually asks for
   it. PDO rejects a parameter the SQL does not use, so a helper that bound it
   unconditionally would break every query that is already site-free. This lets
   a view add "site = :site AND" to one query without touching the others. */
/* A prepared query in one call, with the current property bound when the
   statement asks for it. PDO::query() cannot bind parameters at all, so every
   site-scoped one-liner goes through here instead. */
function mp_q(string $sql, array $args = array()): PDOStatement {
    $st = mp_db()->prepare($sql);
    $st->execute(mp_bind_site($args, $sql));
    return $st;
}

function mp_bind_site(array $args, string $sql, ?string $site = null): array {
    if (strpos($sql, ':site') !== false) $args[':site'] = $site ?? mp_current_site();
    return $args;
}

function mp_metric_put(string $day, string $source, string $metric, float $value,
                       string $dim = '', string $dim2 = '', ?string $site = null): void {
    $st = mp_db()->prepare(
        "INSERT INTO metrics (site, day, source, metric, dim, dim2, value)
         VALUES (:t,:d,:s,:m,:x,:y,:v)
         ON CONFLICT(site, day, source, metric, dim, dim2) DO UPDATE SET value = excluded.value"
    );
    $st->execute(array(':t'=>$site ?? mp_current_site(), ':d'=>$day, ':s'=>$source,
                       ':m'=>$metric, ':x'=>$dim, ':y'=>$dim2, ':v'=>$value));
}

function mp_sum(string $source, string $metric, string $from, string $to, ?string $dim = null, ?string $site = null): float {
    $sql = "SELECT COALESCE(SUM(value),0) v FROM metrics
            WHERE site=:t AND source=:s AND metric=:m AND day BETWEEN :a AND :b";
    $args = array(':t'=>$site ?? mp_current_site(), ':s'=>$source, ':m'=>$metric, ':a'=>$from, ':b'=>$to);
    if ($dim !== null) { $sql .= " AND dim=:x"; $args[':x'] = $dim; }
    $st = mp_db()->prepare($sql); $st->execute($args);
    return (float)$st->fetchColumn();
}

/* Averages, for rates and durations that must not be added up. */
function mp_avg(string $source, string $metric, string $from, string $to, ?string $site = null): float {
    $st = mp_db()->prepare(
        "SELECT COALESCE(AVG(value),0) v FROM metrics
         WHERE site=:t AND source=:s AND metric=:m AND day BETWEEN :a AND :b"
    );
    $st->execute(array(':t'=>$site ?? mp_current_site(), ':s'=>$source, ':m'=>$metric, ':a'=>$from, ':b'=>$to));
    return (float)$st->fetchColumn();
}

function mp_top(string $source, string $metric, string $from, string $to, int $limit = 5): array {
    $st = mp_db()->prepare(
        "SELECT dim, dim2, SUM(value) v FROM metrics
         WHERE site=:t AND source=:s AND metric=:m AND day BETWEEN :a AND :b AND dim <> ''
         GROUP BY dim ORDER BY v DESC LIMIT :l"
    );
    $st->bindValue(':t', mp_current_site());
    $st->bindValue(':s', $source); $st->bindValue(':m', $metric);
    $st->bindValue(':a', $from);   $st->bindValue(':b', $to);
    $st->bindValue(':l', $limit, PDO::PARAM_INT);
    $st->execute();
    return $st->fetchAll();
}

function mp_series(string $source, string $metric, string $from, string $to): array {
    $st = mp_db()->prepare(
        "SELECT day, SUM(value) v FROM metrics
         WHERE site=:t AND source=:s AND metric=:m AND day BETWEEN :a AND :b
         GROUP BY day ORDER BY day"
    );
    $st->execute(array(':t'=>mp_current_site(), ':s'=>$source, ':m'=>$metric, ':a'=>$from, ':b'=>$to));
    return $st->fetchAll();
}

/* Cross-dimension lookup. Sums a paired metric with optional filters on
   either side, which is what the advanced filter bar drives. Passing null for
   a side means "any". */
function mp_pair_sum(string $metric, string $from, string $to, ?string $dim = null, ?string $dim2 = null): float {
    $sql = "SELECT COALESCE(SUM(value),0) FROM metrics
            WHERE site=:t AND source='ga4' AND metric=:m AND day BETWEEN :a AND :b";
    $args = array(':t'=>mp_current_site(), ':m'=>$metric, ':a'=>$from, ':b'=>$to);
    if ($dim  !== null && $dim  !== '') { $sql .= " AND dim=:x";  $args[':x'] = $dim; }
    if ($dim2 !== null && $dim2 !== '') { $sql .= " AND dim2=:y"; $args[':y'] = $dim2; }
    $st = mp_db()->prepare($sql); $st->execute($args);
    return (float)$st->fetchColumn();
}

/* Top values on one side of a paired metric, optionally filtered by the other. */
function mp_pair_top(string $metric, string $from, string $to, string $side = 'dim',
                     ?string $filter = null, int $limit = 10): array {
    $col   = $side === 'dim2' ? 'dim2' : 'dim';
    $other = $side === 'dim2' ? 'dim'  : 'dim2';
    $sql = "SELECT $col dim, SUM(value) v FROM metrics
            WHERE site=:t AND source='ga4' AND metric=:m AND day BETWEEN :a AND :b AND $col <> ''";
    $args = array(':t'=>mp_current_site(), ':m'=>$metric, ':a'=>$from, ':b'=>$to);
    if ($filter !== null && $filter !== '') { $sql .= " AND $other=:f"; $args[':f'] = $filter; }
    $sql .= " GROUP BY $col ORDER BY v DESC LIMIT " . (int)$limit;
    $st = mp_db()->prepare($sql); $st->execute($args);
    return $st->fetchAll();
}

function mp_has_data(string $source): bool {
    $st = mp_db()->prepare("SELECT 1 FROM metrics WHERE site=:t AND source=:s LIMIT 1");
    $st->execute(array(':t'=>mp_current_site(), ':s'=>$source));
    return (bool)$st->fetchColumn();
}

function mp_log_run(string $source, string $status, string $message = ''): void {
    $st = mp_db()->prepare("INSERT INTO runs (site, ran_at, source, status, message) VALUES (:site,:t,:s,:st,:m)");
    $st->execute(array(':site'=>mp_current_site(), ':t'=>gmdate('c'), ':s'=>$source,
                       ':st'=>$status, ':m'=>mb_substr($message, 0, 500)));
}

function mp_last_run(string $source): ?array {
    $st = mp_db()->prepare("SELECT * FROM runs WHERE source=:s ORDER BY id DESC LIMIT 1");
    $st->execute(array(':s'=>$source));
    $r = $st->fetch();
    return $r ?: null;
}

/* ---------- auth ---------------------------------------------------------- */
function mp_is_https(): bool {
    if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') return true;
    /* TLS is terminated upstream here, so the only reliable signal is the
       header the proxy adds. */
    if (!empty($_SERVER['HTTP_X_FORWARDED_PROTO'])
        && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https') return true;
    return (int)($_SERVER['SERVER_PORT'] ?? 0) === 443;
}

function mp_session_start(): void {
    if (session_status() !== PHP_SESSION_NONE) return;
    if (PHP_SAPI === 'cli') return;
    session_set_cookie_params(array(
        'lifetime' => 0, 'path' => '/', 'secure' => mp_is_https(),
        'httponly' => true, 'samesite' => 'Lax',
    ));
    session_name('MPDASH');
    session_start();
}

function mp_is_configured(): bool { return mp_get('admin_hash') !== ''; }
function mp_is_logged_in(): bool { mp_session_start(); return !empty($_SESSION['mp_ok']); }

function mp_require_login(): void {
    if (mp_is_logged_in()) return;
    header('Location: login.php');
    exit;
}

function mp_login(string $user, string $pass): bool {
    /* Two logins may exist: the day-to-day admin, and a private owner
       (super-admin) set only from the command line (tools/set-owner.php).
       Each password_verify runs whatever the username, so timing says nothing
       about which account was tried. The owner takes precedence if both match. */
    $adminHash = mp_get('admin_hash');
    $ownerHash = mp_get('owner_hash');

    $adminOk = hash_equals(mp_get('admin_user'), $user)
             && $adminHash !== '' && password_verify($pass, $adminHash);
    $ownerOk = $ownerHash !== '' && hash_equals(mp_get('owner_user'), $user)
             && password_verify($pass, $ownerHash);

    if (!$adminOk && !$ownerOk) return false;

    mp_session_start();
    session_regenerate_id(true);
    $_SESSION['mp_ok']   = true;
    $_SESSION['mp_user'] = $user;
    $_SESSION['mp_role'] = $ownerOk ? 'owner' : 'admin';
    return true;
}

/* Role of the signed-in user: 'owner' (super-admin) or 'admin'. */
function mp_role(): string { mp_session_start(); return (string)($_SESSION['mp_role'] ?? ''); }
function mp_is_owner(): bool { return mp_is_logged_in() && mp_role() === 'owner'; }

/* Gate for owner-only actions (e.g. rollback). Sends non-owners away. */
function mp_require_owner(): void {
    mp_require_login();
    if (!mp_is_owner()) { http_response_code(403); exit('Forbidden'); }
}

function mp_csrf(): string {
    mp_session_start();
    if (empty($_SESSION['mp_csrf'])) $_SESSION['mp_csrf'] = bin2hex(random_bytes(16));
    return $_SESSION['mp_csrf'];
}

function mp_csrf_ok($t): bool {
    mp_session_start();
    return is_string($t) && !empty($_SESSION['mp_csrf']) && hash_equals($_SESSION['mp_csrf'], $t);
}

/* ---------- helpers ------------------------------------------------------- */
function e($v): string { return htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8'); }
function mp_num($n, int $dp = 0): string { return number_format((float)$n, $dp); }

function mp_secs(float $s): string {
    if ($s <= 0) return '0s';
    $m = (int)floor($s / 60); $r = (int)round($s - $m * 60);
    return $m > 0 ? $m . 'm ' . $r . 's' : $r . 's';
}

function mp_delta(float $now, float $prev): array {
    if ($prev <= 0) return array('pct'=>null, 'dir'=>'flat');
    $pct = (($now - $prev) / $prev) * 100;
    return array('pct'=>$pct, 'dir'=>$pct > 1 ? 'up' : ($pct < -1 ? 'down' : 'flat'));
}

function mp_range(string $preset): array {
    /* Today, and today against yesterday. Only our own analytics can answer
       this: Google publishes complete days, so every other preset deliberately
       stops at yesterday and those are left exactly as they were. */
    if ($preset === 'today' || $preset === '1d') {
        $t = new DateTimeImmutable('today');
        $y = $t->sub(new DateInterval('P1D'));
        return array(
            'from' => $t->format('Y-m-d'), 'to' => $t->format('Y-m-d'),
            'prev_from' => $y->format('Y-m-d'), 'prev_to' => $y->format('Y-m-d'),
            'days' => 1, 'preset' => 'today', 'label' => 'Today',
        );
    }

    $end = new DateTimeImmutable('yesterday');
    $map = array('7d'=>7, '28d'=>28, '90d'=>90, '365d'=>365);
    $days = isset($map[$preset]) ? $map[$preset] : 28;
    $start    = $end->sub(new DateInterval('P' . ($days - 1) . 'D'));
    $prevEnd  = $start->sub(new DateInterval('P1D'));
    $prevFrom = $prevEnd->sub(new DateInterval('P' . ($days - 1) . 'D'));
    return array(
        'from' => $start->format('Y-m-d'),    'to' => $end->format('Y-m-d'),
        'prev_from' => $prevFrom->format('Y-m-d'), 'prev_to' => $prevEnd->format('Y-m-d'),
        'days' => $days, 'preset' => $preset, 'label' => 'Last ' . $days . ' days',
    );
}

/* Which connectors can run. This drives every "not connected yet" state, so a
   panel with no credentials explains itself instead of looking broken. */
function mp_connectors_status(): array {
    $sa = mp_get('google_sa_json') !== '';
    return array(
        'ga4'     => array('name'=>'Google Analytics 4', 'ready'=>$sa && mp_get('ga4_property_id') !== '',   'needs'=>'GA4 property ID and the Google service account'),
        'gsc'     => array('name'=>'Search Console',     'ready'=>$sa && mp_get('gsc_site_url') !== '',      'needs'=>'Verified site URL and the Google service account'),
        'gbp'     => array('name'=>'Business Profile',   'ready'=>$sa && mp_get('gbp_location_ids') !== '',  'needs'=>'Location IDs for both branches'),
        'psi'     => array('name'=>'PageSpeed Insights', 'ready'=>true,  'needs'=>'Runs without a key, an API key just raises the rate limit'),
        'behaviour'=> array('name'=>'On-page behaviour', 'ready'=>true, 'needs'=>'Nothing. Collected on your own server, imported from a spool file.'),
        'analytics'=> array('name'=>'First-party analytics', 'ready'=>mp_get('analytics_on') === '1', 'needs'=>'Nothing. Sessions, pages and events collected on your own server.'),
        'geoip'   => array('name'=>'Country and city', 'ready'=>function_exists('mpa_geo_ready') && mpa_geo_ready(), 'needs'=>'A free MaxMind licence key in Settings, then run tools/geoip-update.sh once.'),
        'keywords'=> array('name'=>'Keyword discovery', 'ready'=>true, 'needs'=>'Nothing. Uses Google suggest, which is free and needs no key.'),
        'competitor'=> array('name'=>'Competitor checks', 'ready'=>mp_get('competitor_sites') !== '', 'needs'=>'A list of competitor domains in Settings.'),
        'semrush' => array('name'=>'SEMrush',            'ready'=>mp_get('semrush_api_key') !== '',         'needs'=>'API key from an account with API units'),
        'yandex'  => array('name'=>'Yandex Metrica',     'ready'=>mp_get('yandex_oauth_token') !== '',      'needs'=>'OAuth token for counter ' . mp_get('yandex_counter_id')),
        'chat'    => array('name'=>'Assistant (Claude)', 'ready'=>mp_get('anthropic_api_key') !== '', 'needs'=>'Anthropic API key. The assistant runs scripted without one.'),
        'ai'      => array('name'=>'AI visibility',      'ready'=>true,  'needs'=>'Prompt results are recorded in the AI page each month'),
    );
}

/* ---------------------------------------------------------------------------
   First-party analytics.

   Loaded last, so its schema and helpers are available everywhere without
   bootstrap having to know anything about them. Function definitions are
   hoisted, so mp_install() above can call mpa_install() even though it is
   defined in a file required after it.
   ------------------------------------------------------------------------ */
/* The site registry and the migration that made room for it. Required
   before analytics.php because mpa_site() now asks the registry which
   property is current instead of deriving one from a setting. */
require_once __DIR__ . '/sites.php';
require_once __DIR__ . '/partners.php';
require_once __DIR__ . '/alerts.php';
require_once __DIR__ . '/satisfaction.php';
require_once __DIR__ . '/migrate.php';

require_once __DIR__ . '/analytics.php';
