<?php
// Fichier: conat_ayf/api/reset_inscriptions.php
// ATTENTION : Ce script supprime TOUTES les inscriptions de la base de données et remet les ID à 1.
// À utiliser uniquement pour le développement ou les tests. Supprimez ce fichier en production !

require_once __DIR__ . '/config/database.php';

header('Content-Type: application/json; charset=UTF-8');

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // TRUNCATE TABLE supprime toutes les lignes et réinitialise l'AUTO_INCREMENT à 1
    $query = "TRUNCATE TABLE inscriptions";
    
    $stmt = $db->prepare($query);
    
    if ($stmt->execute()) {
        echo json_encode([
            "success" => true,
            "message" => "Toutes les inscriptions ont été supprimées avec succès et les ID ont été réinitialisés à 1."
        ]);
    } else {
        echo json_encode([
            "success" => false,
            "message" => "Erreur lors de la suppression des inscriptions."
        ]);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Erreur de base de données : " . $e->getMessage()
    ]);
}
?>
