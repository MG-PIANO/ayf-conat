<?php
// api/wortis_proxy.php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, apikey, apinumc");
header("Content-Type: application/json");

// Logging des erreurs
$logFile = __DIR__ . '/../logs/wortis_proxy.log';
if (!file_exists(__DIR__ . '/../logs')) mkdir(__DIR__ . '/../logs', 0777, true);

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$baseUrl = "https://devhub.wortis.cg";
$apikey = "c6d392fa-ef9c-445f-b24c-ef0218dc0eea";
$apinumc = "aaa77faa-ba9e-4f75-9ce9-e6d2d6ffb481";

// Récupérer l'action depuis l'URL (ex: wortis_proxy.php?action=token)
$action = $_GET['action'] ?? '';

// Récupérer le corps de la requête
$body = file_get_contents('php://input');
$headers = [];

// Transférer l'Authorization header si présent
$allHeaders = getallheaders();
if (isset($allHeaders['Authorization'])) {
    $headers[] = "Authorization: " . $allHeaders['Authorization'];
}
$headers[] = "Content-Type: application/json";
$headers[] = "accept: application/json";

// Analyse du corps de la requête pour aiguiller (MOMO vs CARTE)
$operator = '';
if (!empty($body)) {
    $data = json_decode($body, true);
    $operator = $data['operator'] ?? '';
}

$isCard = ($operator === 'cb');

$targetUrl = "";
switch ($action) {
    case 'token':
        $targetUrl = "$baseUrl/token";
        $headers[] = "apikey: $apikey";
        $headers[] = "apinumc: $apinumc";
        break;
    case 'push':
        // Unified endpoint for modern WortisPay API (supports MOMO and Card via operator field)
        $targetUrl = "$baseUrl/push/money";
        break;
    case 'check':
        // Unified status check endpoint
        $targetUrl = "$baseUrl/check/push/money";
        break;
    default:
        echo json_encode(['error' => 'Invalid action']);
        exit;
}

// Initialiser cURL
$ch = curl_init($targetUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 0);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);

curl_close($ch);

if ($error) {
    error_log("[" . date('Y-m-d H:i:s') . "] PROXY ERROR: $error | URL: $targetUrl\n", 3, $logFile);
    http_response_code(500);
    echo json_encode(['error' => 'Curl error: ' . $error]);
} else {
    if ($httpCode >= 400) {
        error_log("[" . date('Y-m-d H:i:s') . "] TARGET ERROR: HTTP $httpCode | URL: $targetUrl | Response: $response\n", 3, $logFile);
    }
    http_response_code($httpCode);
    echo $response;
}
