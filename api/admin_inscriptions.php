<?php
require_once __DIR__ . '/Database.php';
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");

// Vérification token simple (à améliorer en production)
$headers = getallheaders();
$token = $headers['Authorization'] ?? '';

if (empty($token)) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Non autorisé']);
    exit;
}

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Récupérer les inscriptions avec filtres
        $statut = $_GET['statut'] ?? '';
        $search = $_GET['search'] ?? '';
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = 20;
        $offset = ($page - 1) * $limit;
        
        $query = "SELECT * FROM inscriptions WHERE 1=1";
        $countQuery = "SELECT COUNT(*) as total FROM inscriptions WHERE 1=1";
        $params = [];
        
        if (!empty($statut)) {
            $query .= " AND statut_paiement = :statut";
            $countQuery .= " AND statut_paiement = :statut";
            $params[':statut'] = $statut;
        }
        
        if (!empty($search)) {
            $query .= " AND (nom_complet LIKE :search OR email LIKE :search OR telephone LIKE :search)";
            $countQuery .= " AND (nom_complet LIKE :search OR email LIKE :search OR telephone LIKE :search)";
            $params[':search'] = "%$search%";
        }
        
        $query .= " ORDER BY date_creation DESC LIMIT :limit OFFSET :offset";
        
        // Compter total
        $stmtCount = $db->prepare($countQuery);
        foreach ($params as $key => $value) {
            $stmtCount->bindValue($key, $value);
        }
        $stmtCount->execute();
        $total = $stmtCount->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Récupérer données
        $stmt = $db->prepare($query);
        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        
        $inscriptions = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => $inscriptions,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => (int)$total,
                'pages' => ceil($total / $limit)
            ]
        ]);
        break;
        
    case 'PUT':
        // Mettre à jour le statut de paiement
        $data = json_decode(file_get_contents('php://input'), true);
        $id = $_GET['id'] ?? 0;
        $statut = $data['statut_paiement'] ?? '';
        
        if (!$id || !in_array($statut, ['en_attente', 'paye', 'annule'])) {
            echo json_encode(['success' => false, 'message' => 'Données invalides']);
            exit;
        }
        
        $query = "UPDATE inscriptions SET statut_paiement = :statut, date_paiement = CASE WHEN :statut = 'paye' THEN NOW() ELSE date_paiement END WHERE id = :id";
        $stmt = $db->prepare($query);
        $stmt->bindParam(':statut', $statut);
        $stmt->bindParam(':id', $id);
        
        if ($stmt->execute()) {
            echo json_encode(['success' => true, 'message' => 'Statut mis à jour']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Erreur lors de la mise à jour']);
        }
        break;
}
?>