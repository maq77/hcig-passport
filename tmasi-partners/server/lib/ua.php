<?php
/* User-agent parsing for scans: device, os, browser, in-app scanner, robots. */
declare(strict_types=1);

function tq_is_bot(string $ua, string $method): bool {
    if ($method === 'HEAD' || $ua === '') return true;
    return (bool)preg_match('~bot|crawl|spider|slurp|preview|facebookexternalhit|facebookcatalog|WhatsApp/|TelegramBot|Slackbot|Discordbot|LinkedInBot|Twitterbot|SkypeUriPreview|curl/|Wget|python-requests|Go-http-client|HeadlessChrome|Lighthouse~i', $ua);
}

function tq_in_app(string $ua): string {
    if (preg_match('~Instagram~i', $ua)) return 'instagram';
    if (preg_match('~FBAN|FBAV|FB_IAB|FBIOS~i', $ua)) return 'facebook';
    if (preg_match('~\bLine/~i', $ua)) return 'line';
    if (preg_match('~TikTok|musical_ly|BytedanceWebview~i', $ua)) return 'tiktok';
    if (preg_match('~Snapchat~i', $ua)) return 'snapchat';
    return '';
}

/** @return array{device:string, os:string, browser:string} */
function tq_ua(string $ua): array {
    $os = 'Other';
    if (preg_match('~iPhone|iPad|iPod~i', $ua)) $os = 'iOS';
    elseif (preg_match('~Android~i', $ua)) $os = 'Android';
    elseif (preg_match('~Windows~i', $ua)) $os = 'Windows';
    elseif (preg_match('~Mac OS X|Macintosh~i', $ua)) $os = 'macOS';
    elseif (preg_match('~Linux~i', $ua)) $os = 'Linux';

    $device = 'Desktop';
    if (preg_match('~iPad|Tablet~i', $ua) || ($os === 'Android' && !preg_match('~Mobile~i', $ua))) $device = 'Tablet';
    elseif (preg_match('~iPhone~i', $ua)) $device = 'iPhone';
    elseif (preg_match('~Mobile|Android~i', $ua)) $device = 'Android';

    $browser = 'Other';
    if (preg_match('~SamsungBrowser~i', $ua)) $browser = 'Samsung';
    elseif (preg_match('~EdgA?/|Edg/~i', $ua)) $browser = 'Edge';
    elseif (preg_match('~CriOS|Chrome/~i', $ua)) $browser = 'Chrome';
    elseif (preg_match('~FxiOS|Firefox/~i', $ua)) $browser = 'Firefox';
    elseif (preg_match('~Safari/~i', $ua)) $browser = 'Safari';

    return ['device' => $device, 'os' => $os, 'browser' => $browser];
}

function tq_lang(): string {
    $al = (string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '');
    if (preg_match('~^\s*([a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})?)~', $al, $m)) return strtolower($m[1]);
    return '';
}
