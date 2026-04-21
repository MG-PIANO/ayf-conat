<?php
require_once __DIR__ . '/Database.php';
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");

$database = new Database();
$db = $database->getConnection();

$stats = [];

// Total inscriptions
$query = "SELECT COUNT(*) as total FROM inscriptions";
$stmt = $db->query($query);
$stats['total_inscriptions'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

// Par statut
$query = "SELECT statut_paiement, COUNT(*) as count FROM inscriptions GROUP BY statut_paiement";
$stmt = $db->query($query);
$stats['par_statut'] = [];
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    $stats['par_statut'][$row['statut_paiement']] = $row['count'];
}

// Par type
$query = "SELECT type_inscription, COUNT(*) as count FROM inscriptions GROUP BY type_inscription";
$stmt = $db->query($query);
$stats['par_type'] = [];
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    $stats['par_type'][$row['type_inscription']] = $row['count'];
}

// Montant total collecté
$query = "SELECT SUM(montant_paiement) as total FROM inscriptions WHERE statut_paiement = 'paye'";
$stmt = $db->query($query);
$stats['montant_total'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'] ?? 0;

// Inscriptions aujourd'hui
$query = "SELECT COUNT(*) as count FROM inscriptions WHERE DATE(date_creation) = CURDATE()";
$stmt = $db->query($query);
$stats['aujourd_hui'] = $stmt->fetch(PDO::FETCH_ASSOC)['count'];

echo json_encode(['success' => true, 'data' => $stats]);
?>