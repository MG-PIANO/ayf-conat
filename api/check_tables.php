<?php
require_once __DIR__ . '/config/database.php';

try {
    $database = new Database();
    $db = $database->getConnection();
    
    $stmt = $db->query('SHOW TABLES');
    while($row = $stmt->fetch(PDO::FETCH_NUM)) {
        $table = $row[0];
        $countQuery = $db->query('SELECT count(*) FROM ' . $table);
        $count = $countQuery->fetchColumn();
        echo $table . ": " . $count . " rows\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
?>
