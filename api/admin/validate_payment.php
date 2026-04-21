<?php
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");

require_once '../config/database.php';

$headers = getallheaders();
$token = null;

if (isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
}

if (!$token) {
    echo json_encode(['success' => false, 'message' => 'Non autorisé']);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);
$id = $data['id'] ?? 0;
$statut = $data['statut'] ?? 'paye';

if (!$id) {
    echo json_encode(['success' => false, 'message' => 'ID manquant']);
    exit;
}

$database = new Database();
$db = $database->getConnection();

// Calculer le montant
$query = "SELECT type_inscription FROM inscriptions WHERE id = :id";
$stmt = $db->prepare($query);
$stmt->bindParam(':id', $id);
$stmt->execute();
$type = $stmt->fetch(PDO::FETCH_ASSOC);

$montant = $type['type_inscription'] === 'individuel' ? 100 : 5000;
$total = $montant + ($montant * 0.05);

$updateQuery = "UPDATE inscriptions SET statut_paiement = :statut, montant_paiement = :montant WHERE id = :id";
$updateStmt = $db->prepare($updateQuery);
$updateStmt->bindParam(':statut', $statut);
$updateStmt->bindParam(':montant', $total);
$updateStmt->bindParam(':id', $id);

if ($updateStmt->execute()) {
    echo json_encode(['success' => true, 'message' => 'Statut mis à jour']);
} else {
    echo json_encode(['success' => false, 'message' => 'Erreur mise à jour']);
}
?>