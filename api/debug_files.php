<?php
header('Content-Type: application/json');

$base_path = __DIR__ . '/uploads/';
$result = [];

// Vérifier si le dossier uploads existe
$result['uploads_exists'] = file_exists($base_path);
$result['uploads_writable'] = is_writable($base_path);

// Lister les sous-dossiers
$directories = ['proofs', 'photos', 'documents', 'qrcodes'];
foreach ($directories as $dir) {
    $path = $base_path . $dir;
    $result[$dir] = [
        'exists' => file_exists($path),
        'writable' => is_writable($path),
        'files' => file_exists($path) ? scandir($path) : []
    ];
}

// Chercher un fichier spécifique (si demandé)
if (isset($_GET['file'])) {
    $file = $_GET['file'];
    $found = [];
    foreach ($directories as $dir) {
        $test_path = $base_path . $dir . '/' . $file;
        if (file_exists($test_path)) {
            $found[] = $dir;
        }
    }
    $result['search_for_file'] = $file;
    $result['found_in'] = $found;
}

echo json_encode($result, JSON_PRETTY_PRINT);
?>