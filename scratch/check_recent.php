<?php
require_once 'api/config/database.php';
$database = new Database();
$db = $database->getConnection();
$stmt = $db->query("SELECT id, nom, prenom, statut_paiement FROM inscriptions ORDER BY id DESC LIMIT 10");
$results = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($results, JSON_PRETTY_PRINT);
