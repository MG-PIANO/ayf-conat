<?php
/**
 * api/fix_database.php
 * Version robuste qui vérifie l'existence des colonnes avant de les ajouter.
 */
require_once __DIR__ . '/config/database.php';

header("Content-Type: application/json; charset=UTF-8");

$database = new Database();
$db = $database->getConnection();

function columnExists($db, $table, $column) {
    $stmt = $db->query("SHOW COLUMNS FROM `$table` LIKE '$column'");
    return $stmt->rowCount() > 0;
}

try {
    echo "Démarrage de la mise à jour de la base de données...\n";

    $updates = [
        'transaction_id' => "ALTER TABLE inscriptions ADD COLUMN transaction_id VARCHAR(100) DEFAULT NULL AFTER statut_paiement",
        'methode_paiement' => "ALTER TABLE inscriptions ADD COLUMN methode_paiement VARCHAR(50) DEFAULT NULL AFTER transaction_id",
        'date_paiement' => "ALTER TABLE inscriptions ADD COLUMN date_paiement DATETIME DEFAULT NULL AFTER methode_paiement",
        'langue' => "ALTER TABLE inscriptions ADD COLUMN langue VARCHAR(5) DEFAULT 'fr' AFTER date_maj"
    ];

    foreach ($updates as $col => $sql) {
        if (!columnExists($db, 'inscriptions', $col)) {
            $db->exec($sql);
            echo "- Colonne $col ajoutée avec succès.\n";
        } else {
            echo "- Colonne $col existe déjà.\n";
        }
    }

    echo "\nBase de données à jour !";
    echo json_encode(["success" => true, "message" => "Base de données mise à jour."]);

} catch (Exception $e) {
    echo "\nERREUR : " . $e->getMessage();
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
