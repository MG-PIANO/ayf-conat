<?php
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/url_helper.php';
header("Content-Type: application/json; charset=UTF-8");
ini_set('display_errors', 0);

require_once 'config/database.php';

$response = ['success' => false, 'message' => ''];

try {
    // Vérification de la méthode HTTP
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Méthode non autorisée');
    }

    // Vérification des paramètres
    if (!isset($_POST['inscription_id']) || empty($_POST['inscription_id'])) {
        throw new Exception('ID d\'inscription manquant');
    }

    if (!isset($_FILES['preuve_paiement']) || $_FILES['preuve_paiement']['error'] !== UPLOAD_ERR_OK) {
        $upload_error = $_FILES['preuve_paiement']['error'] ?? 'Aucun fichier';
        throw new Exception('Aucun fichier de preuve fourni (Erreur: ' . $upload_error . ')');
    }

    $inscription_id = intval($_POST['inscription_id']);
    $file = $_FILES['preuve_paiement'];
    
    // Validation du fichier
    $max_size = 5 * 1024 * 1024; // 5MB
    $allowed_types = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    $allowed_extensions = ['jpg', 'jpeg', 'png', 'pdf'];
    
    if ($file['size'] > $max_size) {
        throw new Exception('Fichier trop volumineux (max 5Mo)');
    }
    
    // Vérification du type MIME
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime_type = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);
    
    if (!in_array($mime_type, $allowed_types)) {
        throw new Exception('Type de fichier non autorisé. Formats acceptés: JPG, PNG, PDF');
    }
    
    // Vérification de l'extension
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $allowed_extensions)) {
        throw new Exception('Extension de fichier non autorisée. Formats acceptés: .jpg, .jpeg, .png, .pdf');
    }
    
    // ✅ MODIFICATION ICI : Création du dossier d'upload dans api/uploads/proofs/
    $upload_dir = __DIR__ . '/uploads/proofs/'; // ← On reste dans api/uploads/proofs/
    if (!file_exists($upload_dir)) {
        if (!mkdir($upload_dir, 0777, true)) {
            throw new Exception('Impossible de créer le dossier d\'upload');
        }
    }
    
    // Vérification que le dossier est accessible en écriture
    if (!is_writable($upload_dir)) {
        chmod($upload_dir, 0777);
    }
    
    // Générer un nom unique
    $new_filename = 'proof_' . $inscription_id . '_' . time() . '.' . $ext;
    $file_path = $upload_dir . $new_filename;
    
    // Déplacer le fichier
    if (!move_uploaded_file($file['tmp_name'], $file_path)) {
        throw new Exception('Erreur lors du téléchargement du fichier (erreur de déplacement)');
    }

    // Mise à jour de la base de données
    $database = new Database();
    $db = $database->getConnection();
    
    // Vérifier d'abord si l'inscription existe
    $check_query = "SELECT id FROM inscriptions WHERE id = :id";
    $check_stmt = $db->prepare($check_query);
    $check_stmt->bindParam(':id', $inscription_id, PDO::PARAM_INT);
    $check_stmt->execute();
    
    if ($check_stmt->rowCount() === 0) {
        throw new Exception('Inscription non trouvée dans la base de données');
    }
    
    // Mise à jour
    $query = "UPDATE inscriptions SET 
              preuve_paiement = :preuve_paiement,
              date_maj = NOW()
              WHERE id = :id";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':preuve_paiement', $new_filename);
    $stmt->bindParam(':id', $inscription_id, PDO::PARAM_INT);
    
    if ($stmt->execute()) {
        $response['success'] = true;
        $response['message'] = 'Preuve de paiement enregistrée avec succès';
        // ✅ MODIFICATION ICI : Mettre à jour le chemin retourné dynamiquement
        $baseUrl = getBaseUrl();
        $response['file_path'] = $baseUrl . '/api/uploads/proofs/' . $new_filename;
    } else {
        $error_info = $stmt->errorInfo();
        throw new Exception('Erreur lors de la mise à jour de la base de données: ' . ($error_info[2] ?? 'Erreur inconnue'));
    }

} catch (Exception $e) {
    $response['message'] = $e->getMessage();
    http_response_code(400);
}

echo json_encode($response);
?>