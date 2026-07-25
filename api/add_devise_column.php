<?php
// MIGRATION - Ajouter la colonne `devise` à la table `transactions_paiement`
// Uploader sur Hostinger, exécuter UNE SEULE FOIS, puis SUPPRIMER !

require_once __DIR__ . '/config/database.php';
header("Content-Type: text/html; charset=UTF-8");

try {
    $database = new Database();
    $db = $database->getConnection();

    if (!$db) {
        throw new Exception("Erreur de connexion à la base de données");
    }

    // 1. Vérifier si la table transactions_paiement existe
    $tableCheck = $db->query("SHOW TABLES LIKE 'transactions_paiement'");
    if ($tableCheck->rowCount() === 0) {
        throw new Exception("La table `transactions_paiement` n'existe pas encore. Veuillez exécuter d'abord `migration_transactions.php`.");
    }

    // 2. Vérifier si la colonne `devise` existe déjà
    $columnCheck = $db->query("SHOW COLUMNS FROM `transactions_paiement` LIKE 'devise'");
    $columnExists = $columnCheck->rowCount() > 0;

    if ($columnExists) {
        echo "<h2 style='color:orange'>⚠️ La colonne `devise` existe déjà dans la table `transactions_paiement`.</h2>";
    } else {
        // 3. Ajouter la colonne devise
        $sql = "ALTER TABLE `transactions_paiement` ADD COLUMN `devise` VARCHAR(10) DEFAULT 'XAF' AFTER `montant`";
        $db->exec($sql);
        echo "<h2 style='color:green'>✅ Colonne `devise` ajoutée avec succès à la table `transactions_paiement` !</h2>";
    }

    echo "<p style='color:red'><b>⚠️ SUPPRIMEZ CE FICHIER DE VOTRE SERVEUR APRÈS EXÉCUTION POUR DES RAISONS DE SÉCURITÉ !</b></p>";

} catch (Exception $e) {
    echo "<h2 style='color:red'>❌ Erreur : " . $e->getMessage() . "</h2>";
}
?>
