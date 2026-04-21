<?php
/**
 * Test script for wortispay_callback.php
 */
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' || $_SERVER['SERVER_PORT'] == 443) ? "https://" : "http://";
$callbackUrl = $protocol . $_SERVER['HTTP_HOST'] . str_replace('test_callback.php', 'wortispay_callback.php', $_SERVER['REQUEST_METHOD'] === 'GET' ? $_SERVER['PHP_SELF'] : $_SERVER['SCRIPT_NAME']);
$callbackUrl = str_replace('http://', 'https://', $callbackUrl);

echo "<h1>Test de Rappel Wortis</h1>";
echo "<p>Envoi d'une simulation de succès à : <strong>$callbackUrl</strong></p>";

// Récupérer un ID valide depuis la DB si non spécifié
$testId = $_GET['id'] ?? null;
if (!$testId) {
    try {
        require_once __DIR__ . '/config/database.php';
        $db = (new Database())->getConnection();
        $res = $db->query("SELECT id FROM inscriptions ORDER BY id DESC LIMIT 1")->fetch();
        $testId = $res['id'] ?? 1;
    } catch (Exception $e) {
        $testId = 1;
    }
}

$testData = [
    'transaction_id' => 'TEST_TRANS_' . time(),
    'status' => 'SUCCESS',
    'reference' => 'AYFCONATINDIV' . $testId,
    'amount' => 100
];

$ch = curl_init($callbackUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($testData));
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);

$response = curl_exec($ch);
$info = curl_getinfo($ch);
curl_close($ch);

echo "<h3>Résultat :</h3>";
echo "<p>Code HTTP : " . $info['http_code'] . "</p>";
echo "<pre style='background:#eee; padding:10px;'>" . htmlspecialchars($response) . "</pre>";
echo "<p>Vérifiez maintenant la base de données pour l'ID 1 ou le fichier <code>logs/wortispay_webhook.log</code>.</p>";
