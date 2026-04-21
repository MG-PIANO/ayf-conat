<?php
// Test simple pour voir un fichier
$file = isset($_GET['file']) ? $_GET['file'] : '';

if (!$file) {
    echo "Spécifiez un fichier: test_view.php?file=proof_10_1770631539.jpeg";
    exit;
}

$path = __DIR__ . '/uploads/proofs/' . $file;

if (file_exists($path)) {
    // Afficher l'image directement
    header('Content-Type: image/jpeg');
    readfile($path);
} else {
    echo "Fichier non trouvé: " . $path;
}
?>