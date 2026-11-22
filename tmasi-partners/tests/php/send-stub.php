<?php
/* Local stand-in for the live send.php Form 0 branch: same fields, no mail, then the Sofia hook (contracts/sofia-hook.md). */
declare(strict_types=1);

if (isset($_POST['assist']) && isset($_POST['msg'])) {
    // live send.php sends the mail here first
    $tq = dirname(__DIR__, 2) . '/server/lib/sofia.php';
    if (is_file($tq)) { try { require_once $tq; tmasi_qr_record_sofia($_POST, $_COOKIE); } catch (Throwable $e) {} }
    echo 'success';
    return;
}
echo 'No valid data submitted.';
