<?php
require_once 'config/database.php';
$database = new Database();
$db = $database->getConnection();

try {
    $sql = "ALTER TABLE inscriptions 
            ADD COLUMN recevoir_infos TINYINT(1) DEFAULT 0,
            ADD COLUMN badge_path VARCHAR(255) DEFAULT NULL";
    $db->exec($sql);
    echo json_encode(['success' => true, 'message' => 'Table updated successfully']);
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
