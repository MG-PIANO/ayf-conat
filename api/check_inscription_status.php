<?php
/**
 * api/check_inscription_status.php
 * Permet au frontend de vérifier si le paiement a été validé dans notre propre base de données.
 * Utile comme fallback si l'API de statut Wortis est lente ou si le callback a déjà été reçu.
 */

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/config/database.php';

$id = isset($_GET['id']) ? intval($_GET['id']) : 0;

if (!$id) {
    echo json_encode(['success' => false, 'message' => 'ID manquant']);
    exit;
}

try {
    $database = new Database();
    $db = $database->getConnection();

    $stmt = $db->prepare("SELECT id, statut_paiement, transaction_id, methode_paiement FROM inscriptions WHERE id = :id");
    $stmt->execute([':id' => $id]);
    $result = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($result) {
        echo json_encode([
            'success' => true,
            'status' => $result['statut_paiement'], // 'en_attente', 'paye', 'echoue'
            'transaction_id' => $result['transaction_id'],
            'methode' => $result['methode_paiement']
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Inscription non trouvée'
        ]);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
