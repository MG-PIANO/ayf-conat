<?php
// Activer l'affichage des erreurs pour le débogage
error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/../cors.php';
// conserver en-têtes supplémentaires si nécessaires
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Expose-Headers: Content-Disposition");

// Récupérer les paramètres
$file = isset($_GET['file']) ? $_GET['file'] : '';
$type = isset($_GET['type']) ? $_GET['type'] : '';
$download = isset($_GET['download']) ? intval($_GET['download']) : 0;

// Vérification des paramètres
if (!$file || !$type) {
    http_response_code(400);
    header('Content-Type: application/json');
    die(json_encode(['error' => 'Paramètres manquants']));
}

// Nettoyer le nom du fichier (sécurité)
$file = basename($file);
$file = preg_replace('/[^a-zA-Z0-9._-]/', '', $file);

// TOUS LES FICHIERS SONT DANS proofs DANS VOTRE CAS
$base_path = __DIR__ . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'proofs' . DIRECTORY_SEPARATOR;
$full_path = $base_path . $file;

// Vérifier si le fichier existe
if (!file_exists($full_path)) {
    http_response_code(404);
    header('Content-Type: application/json');
    die(json_encode(['error' => 'Fichier non trouvé']));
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
header('Content-Length: ' . filesize($full_path));
header('Cache-Control: public, max-age=86400');

// Si c'est un téléchargement forcé
if ($download == 1) {
    header('Content-Disposition: attachment; filename="' . $file . '"');
} else {
    header('Content-Disposition: inline; filename="' . $file . '"');
}

// Lire et envoyer le fichier
readfile($full_path);
exit;
?>