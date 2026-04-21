<?php
$_SERVER['REQUEST_METHOD'] = 'POST';
$_POST = [
    'type_inscription' => 'nation',
    'nom_pays' => 'Test Land',
    'nom_president_national' => 'Test President',
    'email_officiel' => 'test@example.com',
    'whatsapp_officiel' => '123456789'
];

try {
    include 'inscription.php';
} catch (Throwable $e) {
    echo "\nFATAL ERROR RECOUGHT: " . $e->getMessage() . " in " . $e->getFile() . " on line " . $e->getLine() . "\n";
}
