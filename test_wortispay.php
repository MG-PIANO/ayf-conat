<?php
/**
 * Test script for WortisPay Integration
 * Place this in your WAMP root or project root and access it via browser.
 */

header('Content-Type: text/html; charset=utf-8');

$config = [
    'apikey' => 'c6d392fa-ef9c-445f-b24c-ef0218dc0eea',
    'apinumc' => 'aaa77faa-ba9e-4f75-9ce9-e6d2d6ffb481',
    // We'll test both URLs
    'urls' => [
        'devhub.wortis.cg' => 'https://devhub.wortis.cg',
        'hub.wortis.cg' => 'https://hub.wortis.cg',
        'hub.wortispay.cg' => 'https://hub.wortispay.cg'
    ]
];

function make_request($url, $method = 'POST', $headers = [], $body = null) {
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method); 
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); // BYPASS SSL FOR TESTING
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

echo "<h1>WortisPay Diagnostic Tool</h1>";

foreach ($config['urls'] as $name => $baseUrl) {
    echo "<h2>Testing URL: $baseUrl</h2>";
    
    // 1. Get Token
    echo "<h3>1. Token Generation</h3>";
    $tokenHeaders = [
        'accept: application/json',
        'apikey: ' . $config['apikey'],
        'apinumc: ' . $config['apinumc'],
        'Content-Type: application/json'
    ];
    
    $result = make_request($baseUrl . '/token', 'POST', $tokenHeaders, new stdClass());
    
    if ($result['error']) {
        echo "<p style='color:red'>CURL Error: " . $result['error'] . "</p>";
    } else {
        echo "<p>HTTP Status: " . $result['info']['http_code'] . "</p>";
        echo "<pre style='background:#f0f0f0; padding:10px;'>" . htmlspecialchars($result['response']) . "</pre>";
        
        $data = json_decode($result['response'], true);
        if (isset($data['access_token'])) {
            $token = $data['access_token'];
            echo "<p style='color:green'>✅ Token obtained successfully!</p>";
            
            // 2. Test MOMO Payment (Simulation)
            echo "<h3>2. Test MOMO Payment Initiation (Airtel)</h3>";
            $paymentHeaders = [
                'accept: application/json',
                'Authorization: Bearer ' . $token,
                'Content-Type: application/json'
            ];
            
            $paymentBody = [
                'operator' => 'airtel',
                'clientkey' => 'CIH',
                'tel' => '056000000',
                'montant' => 100,
                'reference' => 'TEST-' . time(),
                'devis' => 'XAF',
                'description' => 'Test Payment'
            ];
            
            $payResult = make_request($baseUrl . '/push/money', 'POST', $paymentHeaders, $paymentBody);
            echo "<p>HTTP Status: " . $payResult['info']['http_code'] . "</p>";
            echo "<pre style='background:#f0f0f0; padding:10px;'>" . htmlspecialchars($payResult['response']) . "</pre>";

            // 3. Test Card Payment Initiation
            echo "<h3>3. Test Card Payment Initiation</h3>";
            $cardBody = [
                'clientkey' => 'CIH',
                'tel' => '056000000',
                'montant' => 10,
                'reference' => 'TEST-CARD-' . time(),
                'devis' => 'USD',
                'description' => 'Test Card Payment'
            ];
            
            $cardResult = make_request($baseUrl . '/push/card', 'POST', $paymentHeaders, $cardBody);
            echo "<p>HTTP Status: " . $cardResult['info']['http_code'] . "</p>";
            echo "<pre style='background:#f0f0f0; padding:10px;'>" . htmlspecialchars($cardResult['response']) . "</pre>";
        } else {
            echo "<p style='color:red'>❌ Failed to get token.</p>";
        }
    }
    echo "<hr>";
}

?>
