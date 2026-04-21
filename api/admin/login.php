<?php
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");

require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->email) && !empty($data->password)) {
    $query = "SELECT id, nom_complet, email, mot_de_passe, role FROM administrateurs WHERE email = :email AND actif = 1";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $data->email);
    $stmt->execute();

    if ($stmt->rowCount() > 0) {
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (password_verify($data->password, $row['mot_de_passe'])) {
            // Mettre à jour dernière connexion
            $updateQuery = "UPDATE administrateurs SET derniere_connexion = NOW() WHERE id = :id";
            $updateStmt = $db->prepare($updateQuery);
            $updateStmt->bindParam(':id', $row['id']);
            $updateStmt->execute();

            // Générer un token simple (vous pouvez utiliser JWT pour plus de sécurité)
            $token = bin2hex(random_bytes(32));

            echo json_encode([
                'success' => true,
                'message' => 'Connexion réussie',
                'token' => $token,
                'admin' => [
                    'id' => $row['id'],
                    'nom_complet' => $row['nom_complet'],
                    'email' => $row['email'],
                    'role' => $row['role']
                ]
            ]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Mot de passe incorrect']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Email non trouvé']);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'Données incomplètes']);
}
?>