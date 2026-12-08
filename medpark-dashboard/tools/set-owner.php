<?php
/* ==========================================================================
   Set or change the PRIVATE owner (super-admin) login for the dashboard.

   Command line only. There is deliberately no web page for this account, so
   it cannot be discovered, edited or removed from the dashboard interface.
   The normal admin settings form saves a fixed whitelist that does not touch
   owner_user / owner_hash, so the day-to-day admin cannot clobber it either.

   Run on the server, from the dashboard directory:

       php tools/set-owner.php

   It asks for a username and a password (twice) and writes them, hashed, into
   the same secrets.php the dashboard already uses (above the web root). To
   remove the owner login again, run it and enter a blank username.
   ========================================================================== */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {   /* never reachable over the web */
    http_response_code(404);
    exit;
}

require __DIR__ . '/../lib/bootstrap.php';

function so_prompt(string $label, bool $hidden = false): string {
    fwrite(STDERR, $label);
    $isWin = stripos(PHP_OS, 'WIN') === 0;
    if ($hidden && !$isWin) {
        @shell_exec('stty -echo 2>/dev/null');
        $v = (string)fgets(STDIN);
        @shell_exec('stty echo 2>/dev/null');
        fwrite(STDERR, "\n");
    } else {
        $v = (string)fgets(STDIN);
    }
    return rtrim($v, "\r\n");
}

$user = trim(so_prompt('Owner username (blank to remove the owner login): '));

if ($user === '') {
    $ok = mp_save_settings(array('owner_user' => '', 'owner_hash' => ''));
    fwrite(STDERR, $ok
        ? "Owner (super-admin) login removed.\n"
        : 'Could not write ' . MP_SECRETS . ". Nothing changed.\n");
    exit($ok ? 0 : 1);
}

$p1 = so_prompt('Owner password (at least 12 characters): ', true);
$p2 = so_prompt('Repeat password: ', true);

if (strlen($p1) < 12) {
    fwrite(STDERR, "Password must be at least 12 characters. Nothing changed.\n");
    exit(1);
}
if ($p1 !== $p2) {
    fwrite(STDERR, "The two passwords do not match. Nothing changed.\n");
    exit(1);
}

$ok = mp_save_settings(array(
    'owner_user' => $user,
    'owner_hash' => password_hash($p1, PASSWORD_DEFAULT),
));

if (!$ok) {
    fwrite(STDERR, 'Could not write ' . MP_SECRETS . ". Check it is writable. Nothing changed.\n");
    exit(1);
}

fwrite(STDERR, "Owner (super-admin) login set. Sign in at login.php with these details.\n");
exit(0);
