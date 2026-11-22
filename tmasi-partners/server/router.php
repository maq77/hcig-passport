<?php
/* Local only: php -S 127.0.0.1:3019 server/router.php (npm run api). Mirrors the host's rewrites. */
declare(strict_types=1);

$uri = (string)parse_url((string)($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);

if (preg_match('~^/p/([A-Za-z0-9-]{1,20})(/web)?/?$~i', $uri, $m)) {
    $_GET['c'] = $m[1];
    $_GET['w'] = $m[2] ?? '';
    require __DIR__ . '/public/qr/go.php';
    return true;
}
if ($uri === '/qr/api.php') { require __DIR__ . '/public/qr/api.php'; return true; }
if ($uri === '/send.php') { require dirname(__DIR__) . '/tests/php/send-stub.php'; return true; }

if (strpos($uri, '/qr/') === 0 || $uri === '/qr') {
    $dist = dirname(__DIR__) . '/dist';
    $rel = ltrim(substr($uri, 3), '/');
    $file = realpath($dist . '/' . $rel);
    if ($rel === '' || $file === false || !is_file($file) || strpos($file, realpath($dist)) !== 0) $file = $dist . '/index.html';
    if (!is_file($file)) { http_response_code(503); echo 'Run npm run build first.'; return true; }
    $types = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript', 'css' => 'text/css', 'png' => 'image/png', 'svg' => 'image/svg+xml', 'webp' => 'image/webp', 'json' => 'application/json', 'woff2' => 'font/woff2', 'ico' => 'image/x-icon'];
    header('Content-Type: ' . ($types[strtolower(pathinfo($file, PATHINFO_EXTENSION))] ?? 'application/octet-stream'));
    readfile($file);
    return true;
}

http_response_code(404);
echo 'Not found';
return true;
