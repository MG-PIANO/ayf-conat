<?php
require_once 'api/config/database.php';

try {
    $database = new Database();
    $db = $database->getConnection();

    echo "Vérification des colonnes...\n";

    // Vérifier pass_type
    $stmt = $db->query("SHOW COLUMNS FROM inscriptions LIKE 'pass_type'");
    if (!$stmt->fetch()) {
        $db->exec("ALTER TABLE inscriptions ADD COLUMN pass_type VARCHAR(50) DEFAULT 'officiel' AFTER type_inscription");
        echo "Colonne pass_type ajoutée.\n";
    } else {
        echo "Colonne pass_type déjà présente.\n";
    }

    // Vérifier chapitre_appartenance
    $stmt = $db->query("SHOW COLUMNS FROM inscriptions LIKE 'chapitre_appartenance'");
    if (!$stmt->fetch()) {
        $db->exec("ALTER TABLE inscriptions ADD COLUMN chapitre_appartenance VARCHAR(255) AFTER nation_fgbmfi");
        echo "Colonne chapitre_appartenance ajoutée.\n";
    } else {
        echo "Colonne chapitre_appartenance déjà présente.\n";
    }

    // S'assurer que pass_type est renseigné pour les anciens
    $db->exec("UPDATE inscriptions SET pass_type = 'officiel' WHERE pass_type IS NULL");

    echo "Migration terminée avec succès !\n";

} catch (Exception $e) {
    echo "ERREUR : " . $e->getMessage() . "\n";
}
?>
