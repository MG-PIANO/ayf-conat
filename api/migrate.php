<?php
// Fichier: conat_ayf/api/migrate.php
// Script pour mettre à jour la structure de la base de données sur Hostinger

require_once __DIR__ . '/config/database.php';

header('Content-Type: text/plain; charset=UTF-8');

try {
    $database = new Database();
    $db = $database->getConnection();
    
    echo "--- DÉBUT DE LA MIGRATION ---\n\n";

    // 1. Vérifier si la table inscriptions existe
    $tableExists = $db->query("SHOW TABLES LIKE 'inscriptions'")->rowCount() > 0;
    
    if (!$tableExists) {
        die("Erreur: La table 'inscriptions' n'existe pas encore. Veuillez l'importer d'abord.\n");
    }

    // 2. Liste des colonnes à vérifier/ajouter
    $columnsToAdd = [
        'badge_path' => "VARCHAR(255) DEFAULT NULL",
        'qr_code_path' => "VARCHAR(255) DEFAULT NULL",
        'mode_paiement' => "VARCHAR(50) DEFAULT NULL",
        'reference_paiement' => "VARCHAR(100) DEFAULT NULL",
        'date_paiement' => "DATETIME DEFAULT NULL"
    ];

    foreach ($columnsToAdd as $column => $definition) {
        // Vérifier si la colonne existe
        $checkColumn = $db->query("SHOW COLUMNS FROM `inscriptions` LIKE '$column'")->rowCount() > 0;
        
        if (!$checkColumn) {
            echo "Ajout de la colonne: $column... ";
            $db->exec("ALTER TABLE `inscriptions` ADD `$column` $definition");
            echo "OK\n";
        } else {
            echo "La colonne $column existe déjà. Passé.\n";
        }
    }

    echo "\n--- MIGRATION TERMINÉE AVEC SUCCÈS ---";

} catch (PDOException $e) {
    echo "ERREUR : " . $e->getMessage();
}
