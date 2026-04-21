<?php
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json");

$base_path = __DIR__ . '/uploads/';
$proofs_path = $base_path . 'proofs/';
$qrcodes_path = $base_path . 'qrcodes/';

$result = [
    'base_path_exists' => file_exists($base_path),
    'proofs_path_exists' => file_exists($proofs_path),
    'qrcodes_path_exists' => file_exists($qrcodes_path),
    'base_path' => $base_path,
    'proofs_path' => $proofs_path,
    'qrcodes_path' => $qrcodes_path,
    'proofs_files' => [],
    'qrcodes_files' => []
];

if (file_exists($proofs_path)) {
    $result['proofs_files'] = scandir($proofs_path);
}

if (file_exists($qrcodes_path)) {
    $result['qrcodes_files'] = scandir($qrcodes_path);
}

echo json_encode($result, JSON_PRETTY_PRINT);
?>