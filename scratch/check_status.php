<?php
require_once 'api/config/database.php';
$database = new Database();
$db = $database->getConnection();
$stmt = $db->prepare("SELECT id, statut_paiement FROM inscriptions WHERE id = 35");
$stmt->execute();
$result = $stmt->fetch(PDO::FETCH_ASSOC);
echo json_encode($result);
