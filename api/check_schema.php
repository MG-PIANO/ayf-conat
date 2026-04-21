<?php
require_once 'config/database.php';
$database = new Database();
$db = $database->getConnection();
$query = "DESCRIBE inscriptions";
$stmt = $db->prepare($query);
$stmt->execute();
$columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($columns, JSON_PRETTY_PRINT);
?>
