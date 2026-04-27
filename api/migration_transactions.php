<?php
// MIGRATION - Créer la table transactions_paiement
// Uploader sur Hostinger et exécuter UNE SEULE FOIS puis supprimer !

require_once __DIR__ . '/config/database.php';
header("Content-Type: text/html; charset=UTF-8");

try {
    $database = new Database();
    $db = $database->getConnection();

    $sql = "
    CREATE TABLE IF NOT EXISTS `transactions_paiement` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `inscription_id` INT NULL COMMENT 'Référence à l inscription',
        `reference` VARCHAR(100) NOT NULL COMMENT 'Référence unique de la transaction',
        `transaction_id_wortis` VARCHAR(100) NULL COMMENT 'ID renvoyé par WortisPay',
        `nom_client` VARCHAR(200) NULL,
        `telephone` VARCHAR(30) NULL,
        `montant` DECIMAL(10,2) NOT NULL DEFAULT 0,
        `devise` VARCHAR(10) DEFAULT 'XAF',
        `methode_paiement` ENUM('mobile_money','carte_bancaire') NOT NULL,
        `reseau` ENUM('MTN','AIRTEL','CB','INCONNU') DEFAULT 'INCONNU',
        `statut` ENUM('en_attente','reussi','echoue','annule') DEFAULT 'en_attente',
        `type_inscription` VARCHAR(50) NULL,
        `ip_client` VARCHAR(50) NULL,
        `user_agent` VARCHAR(255) NULL,
        `donnees_brutes` TEXT NULL COMMENT 'JSON brut du callback WortisPay',
        `date_creation` DATETIME DEFAULT CURRENT_TIMESTAMP,
        `date_maj` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX `idx_reference` (`reference`),
        INDEX `idx_statut` (`statut`),
        INDEX `idx_reseau` (`reseau`),
        INDEX `idx_inscription` (`inscription_id`),
        INDEX `idx_date` (`date_creation`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='Table dédiée aux transactions de paiement WortisPay';
    ";

    $db->exec($sql);
    echo "<h2 style='color:green'>✅ Table `transactions_paiement` créée avec succès !</h2>";
    echo "<p>La table est prête à recevoir les données de paiement en temps réel.</p>";
    echo "<hr><p style='color:red'><b>⚠️ SUPPRIMEZ CE FICHIER MAINTENANT !</b></p>";

} catch (Exception $e) {
    echo "<h2 style='color:red'>❌ Erreur : " . $e->getMessage() . "</h2>";
}
?>
