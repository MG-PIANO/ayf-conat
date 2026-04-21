<?php
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Max-Age: 3600");

require_once '../config/database.php';
require_once '../url_helper.php';

$id = isset($_GET['id']) ? intval($_GET['id']) : 0;

if (!$id) {
    echo json_encode(['success' => false, 'message' => 'ID manquant']);
    exit;
}

$database = new Database();
$db = $database->getConnection();

$query = "SELECT * FROM inscriptions WHERE id = :id";
$stmt = $db->prepare($query);
$stmt->bindParam(':id', $id);
$stmt->execute();

if ($stmt->rowCount() > 0) {
    $inscription = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Version simplifiée utilisant le helper
    $base_url = getBaseUrl() . '/api/get_file_simple.php?file=';

$inscription['photo_url'] = $inscription['photo_passeport'] ? 
    $base_url . urlencode($inscription['photo_passeport']) : null;

$inscription['document_url'] = $inscription['document_passeport'] ? 
    $base_url . urlencode($inscription['document_passeport']) : null;

$inscription['preuve_url'] = $inscription['preuve_paiement'] ? 
    $base_url . urlencode($inscription['preuve_paiement']) : null;

$inscription['qr_url'] = $inscription['qr_code_path'] ? 
    $base_url . urlencode($inscription['qr_code_path']) : null;

$inscription['badge_url'] = $inscription['badge_path'] ? 
    $base_url . urlencode($inscription['badge_path']) : null;

    echo json_encode([
        'success' => true,
        'inscription' => $inscription
    ]);
} else {
    echo json_encode(['success' => false, 'message' => 'Inscription non trouvée']);
}
?>