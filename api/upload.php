<?php
// api/upload.php
require_once __DIR__ . '/cors.php';
header('Content-Type: application/json');

require_once 'config.php';

// Définir les dossiers de destination dans api/uploads/
$baseDir = __DIR__ . '/uploads/';
$proofsDir = $baseDir . 'proofs/';
$qrcodesDir = $baseDir . 'qrcodes/';

// Créer les dossiers s'ils n'existent pas
foreach ([$baseDir, $proofsDir, $qrcodesDir] as $dir) {
    if (!file_exists($dir)) {
        mkdir($dir, 0777, true);
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $type = $_POST['type'] ?? 'document';
    $inscription_id = $_POST['inscription_id'] ?? null;
    
    if (!$inscription_id) {
        echo json_encode(['success' => false, 'message' => 'ID d\'inscription manquant']);
        exit;
    }
    
    // Gérer l'upload de fichier
    if (isset($_FILES['preuve_paiement'])) {
        $file = $_FILES['preuve_paiement'];
        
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
        $filename = "proof_{$inscription_id}_{$timestamp}_{$random}.{$extension}";
        $targetPath = $proofsDir . $filename;
        $relativePath = 'uploads/proofs/' . $filename;
        
        if (move_uploaded_file($file['tmp_name'], $targetPath)) {
            // Mettre à jour la base de données
            $conn = getDbConnection();
            $sql = "UPDATE inscriptions SET preuve_paiement = ? WHERE id = ?";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param("si", $relativePath, $inscription_id);
            
            if ($stmt->execute()) {
                echo json_encode([
                    'success' => true,
                    'message' => 'Preuve de paiement uploadée avec succès',
                    'path' => $relativePath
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
        echo json_encode(['success' => false, 'message' => 'Aucun fichier reçu']);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'Méthode non autorisée']);
}
?>