<?php
require_once __DIR__ . '/Database.php';
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Méthode non autorisée']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

$email = $data['email'] ?? '';
$password = $data['password'] ?? '';

if (empty($email) || empty($password)) {
    echo json_encode(['success' => false, 'message' => 'Email et mot de passe requis']);
    exit;
}

try {
    $database = new Database();
    $db = $database->getConnection();
    
    $query = "SELECT id, nom_complet, email, mot_de_passe, role, actif FROM administrateurs WHERE email = :email";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $email);
    $stmt->execute();
    
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($admin && password_verify($password, $admin['mot_de_passe']) && $admin['actif']) {
        // Mettre à jour dernière connexion
        $update = "UPDATE administrateurs SET derniere_connexion = NOW() WHERE id = :id";
        $stmtUpdate = $db->prepare($update);
        $stmtUpdate->bindParam(':id', $admin['id']);
        $stmtUpdate->execute();
        
        // Générer token simple (pour production, utilisez JWT)
        $token = bin2hex(random_bytes(32));
        
        echo json_encode([
            'success' => true,
            'message' => 'Connexion réussie',
            'token' => $token,
            'admin' => [
                'id' => $admin['id'],
                'nom_complet' => $admin['nom_complet'],
                'email' => $admin['email'],
                'role' => $admin['role']
            ]
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Email ou mot de passe incorrect']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Erreur serveur: ' . $e->getMessage()]);
}
?>