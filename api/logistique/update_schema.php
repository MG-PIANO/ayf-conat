<?php
require_once __DIR__ . '/../config/database.php';
$database = new Database();
$db = $database->getConnection();
try {
    $db->exec("ALTER TABLE hotels ADD COLUMN website VARCHAR(255) NULL AFTER image");
    echo "Success!";
} catch (Exception $e) {
    if (strpos($e->getMessage(), 'Duplicate column name') !== false) {
        echo "Already exists.";
    } else {
        echo "Error: " . $e->getMessage();
    }
}
?>
