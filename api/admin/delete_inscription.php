<?php
require_once '../config/database.php';

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$headers = getallheaders();
$token = null;

if (isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
}

if (!$token) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Non autorisé']);
    exit();
}

$data = json_decode(file_get_contents('php://input'), true);
$id = $data['id'] ?? null;

if (!$id) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'ID manquant']);
    exit();
}

try {
    $database = new Database();
    $db = $database->getConnection();

    // On supprime d'abord les transactions de paiement associées pour éviter une erreur de clé étrangère
    $stmt1 = $db->prepare("DELETE FROM transactions_paiement WHERE inscription_id = ?");
    $stmt1->execute([$id]);

    // Ensuite on supprime l'inscription
    $stmt2 = $db->prepare("DELETE FROM inscriptions WHERE id = ?");
    $stmt2->execute([$id]);

    if ($stmt2->rowCount() > 0) {
        echo json_encode([
            'success' => true, 
            'message' => 'Inscription supprimée avec succès'
        ]);
    } else {
        echo json_encode([
            'success' => false, 
            'message' => 'Inscription introuvable ou déjà supprimée'
        ]);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Erreur serveur: ' . $e->getMessage()]);
}
?>
