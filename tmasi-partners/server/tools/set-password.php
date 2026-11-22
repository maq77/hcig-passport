<?php
/*
 * Set the admin password. CLI only. Reads the password from STDIN so it never appears in a command line.
 * Run it yourself in your own PowerShell window (not through the chat), via scripts/set-password.ps1,
 * which hides what you type.
 */
declare(strict_types=1);

if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__) . '/lib/bootstrap.php';
require TQ_LIB . '/auth.php';

$pw = rtrim((string)fgets(STDIN), "\r\n");
if (mb_strlen($pw) < 10) { fwrite(STDERR, "Use at least 10 characters. Nothing was changed.\n"); exit(1); }
if (!tq_write_password($pw)) { fwrite(STDERR, "Could not write " . TQ_SECRETS . "\n"); exit(1); }
tq_audit('password_set_cli');
fwrite(STDOUT, "Password saved (hash only) in " . TQ_SECRETS . "\n");
