<?php
/*
 * Backend checks (quickstart scenario 2, contracts/smart-link.md, contracts/admin-api.md, contracts/sofia-hook.md).
 * npm run test:php  — starts its own php -S on a free port with a temporary data folder.
 */
declare(strict_types=1);

$root = dirname(__DIR__, 2);
$data = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'tmasi-qr-test-' . bin2hex(random_bytes(4));
mkdir($data, 0700, true);
putenv('TMASI_QR_DATA=' . $data);
$_SERVER['REMOTE_ADDR'] = '127.0.0.1';

require $root . '/server/lib/bootstrap.php';
require TQ_LIB . '/auth.php';
require TQ_LIB . '/partners.php';
require TQ_LIB . '/cases.php';

$pass = 0; $fail = 0;
function check(string $name, bool $ok, string $detail = ''): void {
    global $pass, $fail;
    if ($ok) { $pass++; echo "  ok   $name\n"; } else { $fail++; echo "  FAIL $name" . ($detail !== '' ? "  -> $detail" : '') . "\n"; }
}

/* Seed. */
tq_write_password('correct-horse-42');
tq_partner_save('Sample Hotel', '', 'navy', 'rounded');            // p001
$p2 = tq_partner_save('Sample Clinic', 'P002', 'teal', 'dots');     // p002
tq_partner_active('p002', false);                                   // paused
check('next code after p001,p002 is p003', tq_next_code() === 'p003', tq_next_code());
check('code normalise', tq_code(' Hotel_Budva 01 ') === 'hotelbudva01');
check('ref in text', tq_ref_in_text("Hello\nREF: P001") === 'p001' && tq_ref_in_text('ref#p002') === 'p002' && tq_ref_in_text('hello') === '');

/* Server. */
$port = 0; $sock = stream_socket_server('tcp://127.0.0.1:0'); $port = (int)explode(':', stream_socket_get_name($sock, false))[1]; fclose($sock);
$php = PHP_BINARY;
$env = array_merge(getenv(), ['TMASI_QR_DATA' => $data]);
$proc = proc_open([$php, '-S', "127.0.0.1:$port", $root . '/server/router.php'], [1 => ['file', $data . '/server.log', 'a'], 2 => ['file', $data . '/server.log', 'a']], $pipes, $root, $env);
for ($i = 0; $i < 50; $i++) { if (@fsockopen('127.0.0.1', $port)) break; usleep(100000); }
$base = "http://127.0.0.1:$port";
$jar = $data . '/jar.txt';

function req(string $method, string $url, array $opt = []): array {
    global $jar;
    $ch = curl_init($url);
    $headers = $opt['headers'] ?? [];
    curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true, CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_USERAGENT => $opt['ua'] ?? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        CURLOPT_HTTPHEADER => $headers]);
    if (empty($opt['nojar'])) { curl_setopt($ch, CURLOPT_COOKIEJAR, $jar); curl_setopt($ch, CURLOPT_COOKIEFILE, $jar); }
    if (isset($opt['cookie'])) curl_setopt($ch, CURLOPT_COOKIE, $opt['cookie']);
    if ($method === 'HEAD') curl_setopt($ch, CURLOPT_NOBODY, true);
    if (isset($opt['json'])) { curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($opt['json'])); $headers[] = 'Content-Type: application/json'; curl_setopt($ch, CURLOPT_HTTPHEADER, $headers); }
    if (isset($opt['form'])) curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($opt['form']));
    $res = (string)curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $hsize = (int)curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    curl_close($ch);
    $head = substr($res, 0, $hsize);
    return ['status' => $status, 'head' => $head, 'body' => substr($res, $hsize), 'json' => json_decode(substr($res, $hsize), true)];
}
function hdr(string $head, string $name): string { return preg_match('~^' . preg_quote($name, '~') . ':\s*(.+)$~mi', $head, $m) ? trim($m[1]) : ''; }

echo "Smart link\n";
$r = req('GET', "$base/p/P001", ['nojar' => true]);
$wa = 'https://api.whatsapp.com/send/?phone=38268939565&text=TMASI%20MEDICAL%20ASSISTANCE%20REQUEST%0AREF%3A%20P001&type=phone_number&app_absent=0';
check('/p/P001 -> 302 WhatsApp with the two lines', $r['status'] === 302 && hdr($r['head'], 'Location') === $wa, $r['status'] . ' ' . hdr($r['head'], 'Location'));
check('/p/P001 sets tm_ref=p001', strpos($r['head'], 'Set-Cookie: tm_ref=p001') !== false);
check('/p/P001 sets tm_refs', (bool)preg_match('~Set-Cookie: tm_refs=p001\.\d{8}~', $r['head']));
check('/p/P001 no-store + noindex', stripos($r['head'], 'Cache-Control: no-store') !== false && stripos($r['head'], 'X-Robots-Tag: noindex') !== false);
$r = req('GET', "$base/p/p001/web", ['nojar' => true, 'cookie' => 'tm_refs=p009.20261101']);
check('/p/p001/web -> 302 site with utm', $r['status'] === 302 && hdr($r['head'], 'Location') === 'https://tmasi.net/?utm_source=p001&utm_medium=partner&utm_campaign=qr', hdr($r['head'], 'Location'));
check('tm_refs keeps earlier partner', (bool)preg_match('~Set-Cookie: tm_refs=p009\.20261101%2Cp001\.\d{8}~', $r['head']), hdr($r['head'], 'Set-Cookie'));
$r = req('GET', "$base/p/NOPE", ['nojar' => true]);
check('unknown code -> home, no cookie', $r['status'] === 302 && hdr($r['head'], 'Location') === 'https://tmasi.net/' && stripos($r['head'], 'Set-Cookie') === false);
$r = req('GET', "$base/p/P002", ['nojar' => true]);
check('paused code -> home, no cookie', $r['status'] === 302 && hdr($r['head'], 'Location') === 'https://tmasi.net/' && stripos($r['head'], 'Set-Cookie') === false);
$r = req('GET', "$base/p/P001", ['nojar' => true, 'ua' => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Instagram 300.0']);
check('Instagram -> Opening WhatsApp page', $r['status'] === 200 && strpos($r['body'], 'Opening WhatsApp') !== false && strpos($r['body'], htmlspecialchars($wa, ENT_QUOTES)) !== false);
req('GET', "$base/p/P001", ['nojar' => true, 'ua' => 'facebookexternalhit/1.1']);
req('HEAD', "$base/p/P001", ['nojar' => true]);
$bots = (int)tq_db()->query("SELECT COUNT(*) FROM scans WHERE is_bot = 1")->fetchColumn();
$humans = (int)tq_db()->query("SELECT COUNT(*) FROM scans WHERE is_bot = 0 AND result = 'ok'")->fetchColumn();
check('preview bot + HEAD recorded as bots', $bots === 2, "bots=$bots");
check('human scans of active code counted', $humans === 3, "humans=$humans");

echo "Admin API\n";
$r = req('GET', "$base/qr/api.php?a=me");
check('me without session -> 401', $r['status'] === 401);
$r = req('POST', "$base/qr/api.php?a=login", ['json' => ['password' => 'nope']]);
check('wrong password -> 401 "Wrong password"', $r['status'] === 401 && ($r['json']['message'] ?? '') === 'Wrong password');
$r = req('POST', "$base/qr/api.php?a=login", ['json' => ['password' => 'correct-horse-42']]);
$csrf = (string)($r['json']['csrf'] ?? '');
check('login -> 200 with csrf', $r['status'] === 200 && strlen($csrf) === 48);
check('session cookie HttpOnly, SameSite=Strict, path /qr/', (bool)preg_match('~Set-Cookie: tmqr=[^;]+;.*path=/qr/;.*HttpOnly; SameSite=Strict~i', $r['head']), hdr($r['head'], 'Set-Cookie'));
$r = req('POST', "$base/qr/api.php?a=partner_save", ['json' => ['name' => 'Hotel Test']]);
check('write without csrf -> 403', $r['status'] === 403);
$r = req('POST', "$base/qr/api.php?a=partner_save", ['json' => ['name' => 'Hotel Test', 'ink' => 'teal', 'shape' => 'dots'], 'headers' => ['X-CSRF: ' . $csrf]]);
check('new partner gets P003', $r['status'] === 200 && ($r['json']['partner']['code'] ?? '') === 'P003' && ($r['json']['existed'] ?? true) === false && ($r['json']['partner']['ink'] ?? '') === 'teal');
$r = req('POST', "$base/qr/api.php?a=partner_save", ['json' => ['name' => 'hotel test'], 'headers' => ['X-CSRF: ' . $csrf]]);
check('same name -> existing partner', ($r['json']['existed'] ?? false) === true && ($r['json']['partner']['code'] ?? '') === 'P003');
$r = req('POST', "$base/qr/api.php?a=partner_save", ['json' => ['name' => 'Other Hotel', 'code' => 'p001'], 'headers' => ['X-CSRF: ' . $csrf]]);
check('code taken -> 409 with usedBy', $r['status'] === 409 && ($r['json']['usedBy'] ?? '') === 'Sample Hotel');
$r = req('POST', "$base/qr/api.php?a=partner_save", ['json' => ['name' => 'Budva Desk', 'code' => 'Hotel-Budva-01'], 'headers' => ['X-CSRF: ' . $csrf]]);
check('custom code kept, shown upper', ($r['json']['partner']['code'] ?? '') === 'HOTEL-BUDVA-01');
$r = req('POST', "$base/qr/api.php?a=partner_save", ['json' => ['name' => ''], 'headers' => ['X-CSRF: ' . $csrf]]);
check('empty name -> 400', $r['status'] === 400);
$r = req('GET', "$base/qr/api.php?a=partners");
$list = $r['json']['partners'] ?? [];
$p1 = array_values(array_filter($list, fn($p) => $p['code'] === 'P001'))[0] ?? [];
check('partners list with counts', count($list) === 4 && ($p1['wa'] ?? -1) === 2 && ($p1['web'] ?? -1) === 1 && ($r['json']['next'] ?? '') === 'P004', json_encode($p1));
$r = req('POST', "$base/qr/api.php?a=partner_active", ['json' => ['code' => 'P003', 'active' => false], 'headers' => ['X-CSRF: ' . $csrf]]);
check('pause partner', ($r['json']['partner']['active'] ?? true) === false);
$r = req('POST', "$base/qr/api.php?a=case_save", ['json' => ['name' => 'Test Client', 'phone' => '+382 00 000 001', 'paste' => "Hi\nREF: P001"], 'headers' => ['X-CSRF: ' . $csrf]]);
check('case from pasted REF -> P001, TM-0001', ($r['json']['case']['partner'] ?? '') === 'P001' && ($r['json']['case']['case_no'] ?? '') === 'TM-0001' && ($r['json']['case']['stage'] ?? '') === 'enquiry');
$r = req('POST', "$base/qr/api.php?a=case_save", ['json' => ['name' => 'Walk In', 'paste' => 'hello'], 'headers' => ['X-CSRF: ' . $csrf]]);
check('case without REF -> Direct', ($r['json']['case']['partner'] ?? 'x') === '');
$r = req('POST', "$base/qr/api.php?a=case_stage", ['json' => ['case_no' => 'TM-0001', 'stage' => 'treated'], 'headers' => ['X-CSRF: ' . $csrf]]);
check('stage -> treated', ($r['json']['case']['stage'] ?? '') === 'treated');
$r = req('POST', "$base/qr/api.php?a=case_stage", ['json' => ['case_no' => 'TM-0001', 'stage' => 'flying'], 'headers' => ['X-CSRF: ' . $csrf]]);
check('bad stage -> 400', $r['status'] === 400);
$r = req('GET', "$base/qr/api.php?a=overview");
$t = $r['json']['totals'] ?? [];
check('overview totals', ($t['wa'] ?? -1) === 2 && ($t['web'] ?? -1) === 1 && ($t['cases'] ?? -1) === 2 && ($t['treated'] ?? -1) === 1 && count($r['json']['series'] ?? []) === 30, json_encode($t));
check('overview ranking: P001 first, scan to case 33.3', (($r['json']['ranking'][0]['code'] ?? '') === 'P001') && (float)($r['json']['ranking'][0]['conv'] ?? 0) === 33.3, json_encode($r['json']['ranking'][0] ?? []));
$r = req('GET', "$base/qr/api.php?a=export&type=cases");
check('CSV export', $r['status'] === 200 && strpos($r['body'], 'case_no,client_name') !== false && stripos($r['head'], 'text/csv') !== false);
$r = req('GET', "$base/qr/api.php?a=recent_scans&hours=6");
check('recent scans', count($r['json']['scans'] ?? []) === 3);
$r = req('POST', "$base/qr/api.php?a=partner_save", ['json' => ['name' => 'X'], 'headers' => ['X-CSRF: ' . $csrf, 'Origin: https://evil.example']]);
check('foreign Origin -> 403', $r['status'] === 403);

echo "Sofia hook\n";
$msg = "TMASI MEDICAL ASSISTANCE REQUEST\nREF: P001\n\nWho needs medical assistance: Myself\nPatient full name: Ana Test\nLocation: Budva, Montenegro\nHotel: Sample Hotel\nAssistance needed: Doctor consultation / Medical visit\nTravel / medical insurance: Yes\nInsurance company: Secret Insurer\nPolicy number: 999\nWhatsApp / phone: +382 00 000 002\nConsent to process personal and medical information: Yes";
$r = req('POST', "$base/send.php", ['nojar' => true, 'form' => ['fname' => 'Ana Test', 'mail' => '', 'mobile' => '+382 00 000 002', 'subject' => 'TMASI medical assistance request', 'msg' => $msg, 'assist' => '1', 'ref' => 'p001'], 'cookie' => 'tm_ref=p001; tm_refs=p003.20261120%2Cp001.20261122']);
$c = tq_db()->query("SELECT c.*, p.code pcode FROM cases c LEFT JOIN partners p ON p.id = c.partner_id WHERE source = 'sofia' ORDER BY id DESC LIMIT 1")->fetch();
check('send.php still answers success', trim($r['body']) === 'success');
check('Sofia case recorded for P001', $c && $c['pcode'] === 'p001' && $c['client_name'] === 'Ana Test' && $c['stage'] === 'enquiry', json_encode($c));
check('Sofia case: location + assistance, no insurance data', $c && $c['location'] === 'Budva, Montenegro' && $c['assistance'] === 'Doctor consultation / Medical visit' && strpos(json_encode($c), 'Secret Insurer') === false);
check('Sofia case: partners touched = P003', $c && json_decode($c['touched'], true) === ['p003'], $c['touched'] ?? '');
$r = req('POST', "$base/send.php", ['nojar' => true, 'form' => ['fname' => 'Bo Direct', 'mobile' => '+1', 'msg' => "TMASI MEDICAL ASSISTANCE REQUEST\nPatient full name: Bo Direct", 'assist' => '1']]);
$c = tq_db()->query("SELECT * FROM cases WHERE source = 'sofia' ORDER BY id DESC LIMIT 1")->fetch();
check('Sofia without a code -> Direct', $c && $c['client_name'] === 'Bo Direct' && $c['partner_id'] === null);

echo "Login lockout\n";
req('POST', "$base/qr/api.php?a=logout", ['json' => [], 'headers' => ['X-CSRF: ' . $csrf]]);
for ($i = 0; $i < 5; $i++) $r = req('POST', "$base/qr/api.php?a=login", ['json' => ['password' => 'bad' . $i]]);
check('5th wrong try locks (429)', $r['status'] === 429 && ($r['json']['message'] ?? '') === 'Too many tries. Try again in 15 minutes.', $r['status'] . ' ' . ($r['json']['message'] ?? ''));
$r = req('POST', "$base/qr/api.php?a=login", ['json' => ['password' => 'correct-horse-42']]);
check('locked even with the right password', $r['status'] === 429);

proc_terminate($proc);
echo "\n$pass passed, $fail failed\n";
exit($fail === 0 ? 0 : 1);
