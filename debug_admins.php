<?php
require_once 'api/config/database.php';
$db = (new Database())->getConnection();
$stmt = $db->query("SELECT email FROM administrateurs");
$admins = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "Admins existants:\n";
foreach($admins as $a) {
    echo "- " . $a['email'] . "\n";
}
?>
