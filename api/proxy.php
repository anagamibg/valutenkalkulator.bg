<?php
/**
 * Frankfurter API proxy with file-based caching
 * Endpoints:
 *   ?action=rates&base=EUR    → all rates (base EUR default)
 *   ?action=history&from=USD&to=BGN&days=30  → historical rates
 *   ?action=currencies        → list of supported currencies
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Cache-Control: public, max-age=60');

$cacheDir = __DIR__ . '/cache';
if (!is_dir($cacheDir)) mkdir($cacheDir, 0755, true);

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'rates':
        $base = strtoupper(preg_replace('/[^a-zA-Z]/', '', $_GET['base'] ?? 'EUR'));
        echo json_encode(getCachedRates($base, $cacheDir));
        break;

    case 'history':
        $from = strtoupper(preg_replace('/[^a-zA-Z]/', '', $_GET['from'] ?? 'EUR'));
        $to   = strtoupper(preg_replace('/[^a-zA-Z]/', '', $_GET['to'] ?? 'BGN'));
        $days = min(max(intval($_GET['days'] ?? 30), 7), 365);
        echo json_encode(getHistory($from, $to, $days, $cacheDir));
        break;

    case 'currencies':
        echo json_encode(getCachedCurrencies($cacheDir));
        break;

    default:
        http_response_code(400);
        echo json_encode(['error' => 'Invalid action. Use: rates, history, currencies']);
}

/* ─── Rates ─────────────────────────────────────────── */

function getCachedRates(string $base, string $cacheDir): array {
    $cacheKey = 'rates_' . $base;
    $cacheTTL = 300; // 5 min

    $cached = readCache($cacheDir, $cacheKey, $cacheTTL);
    if ($cached !== null) {
        $cached['cached'] = true;
        return $cached;
    }

    $url = "https://api.frankfurter.dev/v1/latest?base={$base}";
    $data = fetchUrl($url);

    if ($data && isset($data['rates'])) {
        $data['rates'][$base] = 1.0;
        ksort($data['rates']);
        writeCache($cacheDir, $cacheKey, $data);
        return $data;
    }

    // Stale cache fallback
    $stale = readCache($cacheDir, $cacheKey, 86400);
    if ($stale) {
        $stale['stale'] = true;
        return $stale;
    }

    return ['error' => 'Failed to fetch rates', 'rates' => []];
}

/* ─── History ───────────────────────────────────────── */

function getHistory(string $from, string $to, int $days, string $cacheDir): array {
    $endDate   = date('Y-m-d');
    $startDate = date('Y-m-d', strtotime("-{$days} days"));

    $cacheKey = "history_{$from}_{$to}_{$days}";
    $cacheTTL = $days <= 30 ? 900 : 3600; // 15min for 30d, 1h for longer

    $cached = readCache($cacheDir, $cacheKey, $cacheTTL);
    if ($cached !== null) {
        $cached['cached'] = true;
        return $cached;
    }

    $url = "https://api.frankfurter.dev/v1/{$startDate}..{$endDate}?from={$from}&to={$to}";
    $data = fetchUrl($url);

    if ($data && isset($data['rates'])) {
        $result = [
            'from'  => $from,
            'to'    => $to,
            'start' => $startDate,
            'end'   => $endDate,
            'rates' => $data['rates'],
        ];
        writeCache($cacheDir, $cacheKey, $result);
        return $result;
    }

    $stale = readCache($cacheDir, $cacheKey, 86400);
    if ($stale) {
        $stale['stale'] = true;
        return $stale;
    }

    return ['error' => 'Failed to fetch history', 'rates' => []];
}

/* ─── Currencies ────────────────────────────────────── */

function getCachedCurrencies(string $cacheDir): array {
    $cacheKey = 'currencies';
    $cacheTTL = 86400; // 24h

    $cached = readCache($cacheDir, $cacheKey, $cacheTTL);
    if ($cached !== null) return $cached;

    $url = "https://api.frankfurter.dev/v1/currencies";
    $data = fetchUrl($url);

    if ($data && is_array($data)) {
        writeCache($cacheDir, $cacheKey, $data);
        return $data;
    }

    $stale = readCache($cacheDir, $cacheKey, 604800);
    return $stale ?? ['error' => 'Failed to fetch currencies'];
}

/* ─── Cache helpers ─────────────────────────────────── */

function readCache(string $dir, string $key, int $ttl): ?array {
    $file = $dir . '/' . md5($key) . '.json';
    if (!file_exists($file)) return null;
    if ((time() - filemtime($file)) > $ttl) return null;
    $data = json_decode(file_get_contents($file), true);
    return is_array($data) ? $data : null;
}

function writeCache(string $dir, string $key, array $data): void {
    $file = $dir . '/' . md5($key) . '.json';
    file_put_contents($file, json_encode($data, JSON_UNESCAPED_UNICODE), LOCK_EX);
}

/* ─── HTTP helper ───────────────────────────────────── */

function fetchUrl(string $url): ?array {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 10,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_HTTPHEADER     => ['Accept: application/json'],
        CURLOPT_USERAGENT      => 'ValutenKalkulator/1.0',
        CURLOPT_SSL_VERIFYPEER => true,
    ]);
    $body = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);

    if ($code >= 200 && $code < 300 && $body) {
        return json_decode($body, true);
    }
    return null;
}
