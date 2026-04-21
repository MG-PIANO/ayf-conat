<?php
// api/upload_file.php
require_once __DIR__ . '/cors.php';
header('Content-Type: application/json');

require_once 'config.php';

// Créer les dossiers s'ils n'existent pas
$baseDir = __DIR__;
$uploadsDir = $baseDir . '/uploads/';
$proofsDir = $uploadsDir . 'proofs/';
$docsDir = $uploadsDir . 'documents/';

foreach ([$uploadsDir, $proofsDir, $docsDir] as $dir) {
    if (!file_exists($dir)) {
        mkdir($dir, 0777, true);
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $type = $_POST['type'] ?? 'document';
    $inscription_id = $_POST['inscription_id'] ?? null;
    
    if (!isset($_FILES['preuve_paiement']) && !isset($_FILES['proof'])) {
        echo json_encode(['success' => false, 'message' => 'Aucun fichier reçu']);
        exit;
    }
    
    $file = isset($_FILES['preuve_paiement']) ? $_FILES['preuve_paiement'] : $_FILES['proof'];
    
    // Validation
    $allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    $maxSize = 5 * 1024 * 1024; // 5MB
    
    if (!in_array($file['type'], $allowedTypes)) {
        echo json_encode(['success' => false, 'message' => 'Type de fichier non autorisé']);
        exit;
    }
    
    if ($file['size'] > $maxSize) {
        echo json_encode(['success' => false, 'message' => 'Fichier trop volumineux (max 5MB)']);
        exit;
    }
    
    // Générer un nom unique
    $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
    $timestamp = time();
    $random = bin2hex(random_bytes(8));
    
    if ($type === 'proof') {
        $filename = "proof_{$inscription_id}_{$timestamp}_{$random}.{$extension}";
        $targetDir = $proofsDir;
        $subFolder = 'proofs/';
    } else {
        $filename = "doc_{$inscription_id}_{$timestamp}_{$random}.{$extension}";
        $targetDir = $docsDir;
        $subFolder = 'documents/';
    }
    
    $targetPath = $targetDir . $filename;
    $relativePath = 'uploads/' . $subFolder . $filename;
    
    if (move_uploaded_file($file['tmp_name'], $targetPath)) {
        // Enregistrer dans la base de données
        $conn = getDbConnection();
        
        if ($type === 'proof') {
            $sql = "UPDATE inscriptions SET preuve_paiement = ? WHERE id = ?";
        } else {
            $sql = "UPDATE inscriptions SET document_passeport = ? WHERE id = ?";
        }
        
        $stmt = $conn->prepare($sql);
        $stmt->bind_param("si", $relativePath, $inscription_id);
        
        if ($stmt->execute()) {
            echo json_encode([
                'success' => true,
                'message' => 'Fichier uploadé avec succès',
                'path' => $relativePath,
                'filename' => $filename
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Erreur base de données']);
        }
        
        $stmt->close();
        $conn->close();
    } else {
        echo json_encode(['success' => false, 'message' => 'Erreur lors de l\'upload']);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'Méthode non autorisée']);
}
?>