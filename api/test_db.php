<?php
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");

require_once 'config/database.php';

$response = [
    "success" => false,
    "message" => "",
    "details" => []
];

try {
    $database = new Database();
    $db = $database->getConnection();
    
    if($db) {
        $response["success"] = true;
        $response["message"] = "Connexion réussie à la base de données !";
        
        // Tester une petite requête
        $stmt = $db->query("SHOW TABLES");
        $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
        $response["details"]["tables_found"] = $tables;
    } else {
        $response["message"] = "La connexion a retourné null (vérifiez config/database.php)";
    }
} catch (Exception $e) {
    $response["message"] = "Une erreur est survenue lors du test.";
    $response["details"]["error"] = $e->getMessage();
}

echo json_encode($response, JSON_PRETTY_PRINT);
?>
