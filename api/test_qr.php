<?php
// Test generate_qr.php
$id = 1; // Change to a valid ID in your DB
$url = "http://localhost/conat_ayf/api/generate_qr.php?id=" . $id;

echo "Testing URL: " . $url . "\n\n";

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);

echo "Response:\n";
echo $response;
?>
