<?php
// get_file_simple.php - Version auto-détection
// Allow requests from both local development and deployed site.  Using a
// wildcard is simplest for public APIs, but you can restrict to specific
// origins if needed.
if (isset($_SERVER['HTTP_ORIGIN'])) {
    // In production you might want to compare against a whitelist array
    header('Access-Control-Allow-Origin: ' . $_SERVER['HTTP_ORIGIN']);
} else {
    header('Access-Control-Allow-Origin: *');
}
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$file = isset($_GET['file']) ? $_GET['file'] : '';

if (!$file) {
    http_response_code(400);
    die('Paramètre file manquant');
}

// Nettoyer le nom du fichier
$file = basename($file);

// Liste des emplacements possibles
$base_path = __DIR__ . '/uploads/';
$locations = [
    $base_path . 'proofs/' . $file,  // Preuves paiement
    $base_path . 'qrcodes/' . $file, // QR Codes
    $base_path . 'badges/' . $file,  // Badges
    $base_path . $file               // Directement dans uploads/ (photos/docs)
];

$file_path = null;
foreach ($locations as $path) {
    if (file_exists($path)) {
        $file_path = $path;
        break;
    }
}

if (!$file_path) {
    http_response_code(404);
    die('Fichier non trouvé');
}

// Déterminer le type MIME
$extension = strtolower(pathinfo($file, PATHINFO_EXTENSION));
$mime_types = [
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'gif' => 'image/gif',
    'pdf' => 'application/pdf'
];

$mime = isset($mime_types[$extension]) ? $mime_types[$extension] : 'application/octet-stream';

// Envoyer les en-têtes
header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($file_path));
header('Cache-Control: public, max-age=86400');

// Si c'est un téléchargement
if (isset($_GET['download']) && $_GET['download'] == 1) {
    header('Content-Disposition: attachment; filename="' . $file . '"');
} else {
    header('Content-Disposition: inline; filename="' . $file . '"');
}

// Lire et envoyer le fichier
readfile($file_path);
exit;
?>