<?php
$config = [
    'apikey' => 'c6d392fa-ef9c-445f-b24c-ef0218dc0eea',
    'apinumc' => 'aaa77faa-ba9e-4f75-9ce9-e6d2d6ffb481'
];
$ch = curl_init('https://devhub.wortis.cg/token');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['apikey: ' . $config['apikey'], 'apinumc: ' . $config['apinumc']]);
curl_setopt($ch, CURLOPT_POST, 1);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, 0);
$res = json_decode(curl_exec($ch), true);
$token = $res['access_token'];

$ch = curl_init('https://devhub.wortis.cg/push/money');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Authorization: Bearer ' . $token, 'Content-Type: application/json']);
curl_setopt($ch, CURLOPT_POST, 1);
$paymentBody = [
    'operator' => 'airtel',
    'clientkey' => 'wortis',
    'tel' => '056000000',
    'montant' => 50,
    'reference' => 'TESTAIRTEL' . time(),
    'devis' => 'XAF',
    'description' => 'Test Payment'
];
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($paymentBody));
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, 0);
$initRes = json_decode(curl_exec($ch), true);
echo "Initiate Airtel:\n";
print_r($initRes);

$id_wp = $initRes['response']['data']['transaction']['id'] ?? $initRes['response']['id_wp'] ?? $initRes['response']['transID'] ?? null;
if (!$id_wp) die("No id_wp found\n");

echo "\nid_wp: $id_wp\n";

$ch2 = curl_init('https://devhub.wortis.cg/check/push/money');
curl_setopt($ch2, CURLOPT_RETURNTRANSFER, 1);
curl_setopt($ch2, CURLOPT_HTTPHEADER, ['Authorization: Bearer ' . $token, 'Content-Type: application/json']);
curl_setopt($ch2, CURLOPT_POST, 1);
curl_setopt($ch2, CURLOPT_POSTFIELDS, json_encode(['operator' => 'airtel', 'clientkey' => 'wortis', 'id_wp' => $id_wp]));
curl_setopt($ch2, CURLOPT_SSL_VERIFYPEER, 0);
echo "Check Airtel:\n";
echo curl_exec($ch2);
?>
