<?php
/**
 * Star rating system
 * GET  → fetch current average and total votes
 * POST → submit a new rating (1-5)
 * Data stored in JSON file
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$dataDir  = __DIR__ . '/data';
$dataFile = $dataDir . '/ratings.json';

if (!is_dir($dataDir)) mkdir($dataDir, 0755, true);

// Initialize data file if it doesn't exist
if (!file_exists($dataFile)) {
    file_put_contents($dataFile, json_encode([
        'totalScore' => 0,
        'totalVotes' => 0,
        'votes'      => [],
    ], JSON_PRETTY_PRINT), LOCK_EX);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $data = json_decode(file_get_contents($dataFile), true);
    $average = $data['totalVotes'] > 0
        ? round($data['totalScore'] / $data['totalVotes'], 1)
        : 0;

    echo json_encode([
        'average'    => $average,
        'totalVotes' => $data['totalVotes'],
    ]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $score = intval($input['score'] ?? 0);

    if ($score < 1 || $score > 5) {
        http_response_code(400);
        echo json_encode(['error' => 'Score must be between 1 and 5']);
        exit;
    }

    // Rate limiting by IP (max 1 vote per IP per day)
    // Use CF-Connecting-IP (Cloudflare) or X-Forwarded-For for real client IP
    $ip = $_SERVER['HTTP_CF_CONNECTING_IP']
        ?? $_SERVER['HTTP_X_FORWARDED_FOR']
        ?? $_SERVER['REMOTE_ADDR']
        ?? 'unknown';
    // X-Forwarded-For may contain multiple IPs; use the first one
    if (strpos($ip, ',') !== false) {
        $ip = trim(explode(',', $ip)[0]);
    }
    $ipHash = md5($ip . date('Y-m-d'));

    $data = json_decode(file_get_contents($dataFile), true);

    if (in_array($ipHash, $data['votes'] ?? [])) {
        $average = $data['totalVotes'] > 0
            ? round($data['totalScore'] / $data['totalVotes'], 1)
            : 0;
        echo json_encode([
            'average'    => $average,
            'totalVotes' => $data['totalVotes'],
            'message'    => 'already_voted',
        ]);
        exit;
    }

    $data['totalScore'] += $score;
    $data['totalVotes'] += 1;
    $data['votes'][] = $ipHash;

    // Keep only last 10000 IP hashes to prevent file bloat
    if (count($data['votes']) > 10000) {
        $data['votes'] = array_slice($data['votes'], -5000);
    }

    file_put_contents($dataFile, json_encode($data, JSON_PRETTY_PRINT), LOCK_EX);

    $average = round($data['totalScore'] / $data['totalVotes'], 1);

    echo json_encode([
        'average'    => $average,
        'totalVotes' => $data['totalVotes'],
        'message'    => 'success',
    ]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);
