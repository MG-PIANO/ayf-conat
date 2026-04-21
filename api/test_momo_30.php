<?php
/**
 * Test script for MOMO Payment with 30 XAF
 */

header('Content-Type: text/html; charset=utf-8');

$config = [
    'apikey' => 'c6d392fa-ef9c-445f-b24c-ef0218dc0eea',
    'apinumc' => 'aaa77faa-ba9e-4f75-9ce9-e6d2d6ffb481',
    'baseUrl' => 'https://devhub.wortis.cg' // Match wortispay.service.ts
];

function make_request($url, $method = 'POST', $headers = [], $body = null) {
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);
    
    if ($body) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    }
    
    $response = curl_exec($ch);
    $info = curl_getinfo($ch);
    $error = curl_error($ch);
    curl_close($ch);
    
    return [
        'response' => $response,
        'info' => $info,
        'error' => $error
    ];
}

$message = '';
$output = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['phone'])) {
    $phone = preg_replace('/[^0-9]/', '', $_POST['phone']);
    $operator = $_POST['operator'] ?? 'airtel';
    
    if (strlen($phone) < 9) {
        $message = "<p style='color:red'>Numéro invalide</p>";
    } else {
        // 1. Get Token
        $tokenHeaders = [
            'accept: application/json',
            'apikey: ' . $config['apikey'],
            'apinumc: ' . $config['apinumc'],
            'Content-Type: application/json'
        ];
        
        $tokenResult = make_request($config['baseUrl'] . '/token', 'POST', $tokenHeaders, new stdClass());
        $tokenData = json_decode($tokenResult['response'], true);
        
        $output .= "<h4>1. Token Generation Debug</h4>";
        $output .= "<p>URL: " . $config['baseUrl'] . "/token</p>";
        $output .= "<p>HTTP Status: " . $tokenResult['info']['http_code'] . "</p>";
        if ($tokenResult['error']) $output .= "<p style='color:red'>CURL Error: " . $tokenResult['error'] . "</p>";
        $output .= "<pre style='background:#eee; padding:5px;'>" . htmlspecialchars($tokenResult['response']) . "</pre>";
        
        if (isset($tokenData['access_token'])) {
            $token = $tokenData['access_token'];
            
            // 2. Initiate Payment
            $paymentHeaders = [
                'accept: application/json',
                'Authorization: Bearer ' . $token,
                'Content-Type: application/json'
            ];
            
            $paymentBody = [
                'operator' => $operator,
                'clientkey' => 'CIH',
                'tel' => $phone,
                'montant' => 30, // 30 FRANC CFA TEST
                'reference' => 'TEST-30FR-' . time(),
                'devis' => 'XAF',
                'description' => 'Test Inscription 30 XAF'
            ];
            
            $payResult = make_request($config['baseUrl'] . '/push/money', 'POST', $paymentHeaders, $paymentBody);
            
            $output = "<h3>Résultat de l'initiation</h3>";
            $output .= "<p>HTTP Status: " . $payResult['info']['http_code'] . "</p>";
            $output .= "<pre style='background:#f0f0f0; padding:10px; border-radius:5px; overflow:auto;'>" . htmlspecialchars($payResult['response']) . "</pre>";
            
            $resDecoded = json_decode($payResult['response'], true);
            if (isset($resDecoded['response']['status']) && ($resDecoded['response']['status'] === 'PENDING' || $resDecoded['response']['status'] === 'Success.')) {
                $message = "<p style='color:green; font-weight:bold;'>✅ Requête envoyée ! Vérifiez votre téléphone pour valider le paiement de 30 FRANC.</p>";
            } else {
                $message = "<p style='color:orange'>L'API a répondu, mais le statut n'est pas PENDING. Vérifiez les détails ci-dessous.</p>";
            }
        } else {
            $message = "<p style='color:red'>❌ Échec de génération du token. Vérifiez vos clés API.</p>";
            $output = "<pre>" . htmlspecialchars($tokenResult['response']) . "</pre>";
        }
    }
}
?>

<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test MOMO 30 XAF</title>
    <style>
        body { font-family: sans-serif; max-width: 600px; margin: 40px auto; padding: 20px; line-height: 1.6; background: #f9f9f9; }
        .card { background: white; padding: 30px; border-radius: 12px; shadow: 0 4px 6px rgba(0,0,0,0.1); border: 1px solid #eee; }
        h1 { color: #2c3e50; margin-top: 0; }
        label { display: block; margin-bottom: 8px; font-weight: bold; }
        input, select { width: 100%; padding: 12px; margin-bottom: 20px; border: 1px solid #ddd; border-radius: 6px; box-sizing: border-box; }
        button { background: #007bff; color: white; border: none; padding: 12px 20px; border-radius: 6px; cursor: pointer; font-weight: bold; width: 100%; transition: background 0.2s; }
        button:hover { background: #0056b3; }
        .result { margin-top: 30px; }
        .info { font-size: 0.9em; color: #666; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class="card">
        <h1>Test Paiement MoMo (30 FRANC)</h1>
        <p class="info">Ce script permet de tester l'intégration WortisPay avec un montant réel de 30 XAF.</p>
        
        <?php echo $message; ?>

        <form method="POST">
            <label for="operator">Opérateur</label>
            <select name="operator" id="operator">
                <option value="airtel">Airtel Money</option>
                <option value="mtn">MTN MoMo</option>
            </select>

            <label for="phone">Numéro de téléphone</label>
            <input type="text" name="phone" id="phone" placeholder="056000000" required value="<?php echo isset($_POST['phone']) ? htmlspecialchars($_POST['phone']) : ''; ?>">

            <button type="submit">Lancer le paiement (30 XAF)</button>
        </form>

        <div class="result">
            <?php echo $output; ?>
        </div>
    </div>
</body>
</html>
