<?php
// MIGRATION - Ajouter colonnes de commissions à transactions_paiement

require_once __DIR__ . '/config/database.php';
header("Content-Type: text/html; charset=UTF-8");

try {
    $database = new Database();
    $db = $database->getConnection();

    $sql = "
    ALTER TABLE `transactions_paiement`
    ADD COLUMN `taux_commission` DECIMAL(5,2) DEFAULT 0 AFTER `montant`,
    ADD COLUMN `montant_commission` DECIMAL(10,2) DEFAULT 0 AFTER `taux_commission`,
    ADD COLUMN `montant_net` DECIMAL(10,2) DEFAULT 0 AFTER `montant_commission`;
    ";

    $db->exec($sql);
    echo "<h2 style='color:green'>✅ Table `transactions_paiement` modifiée avec succès !</h2>";
    echo "<p>Les colonnes taux_commission, montant_commission et montant_net ont été ajoutées.</p>";

    // Mettre à jour les données existantes (Rétroactif)
    // On suppose que tous les paiements CB avaient 7% et les mobiles 5%
    $sql_update = "
    UPDATE `transactions_paiement` 
    SET 
        `taux_commission` = CASE WHEN `methode_paiement` = 'carte_bancaire' THEN 0.07 ELSE 0.05 END,
        `montant_commission` = `montant` * (CASE WHEN `methode_paiement` = 'carte_bancaire' THEN 0.07 ELSE 0.05 END),
        `montant_net` = `montant` - (`montant` * (CASE WHEN `methode_paiement` = 'carte_bancaire' THEN 0.07 ELSE 0.05 END))
    WHERE `montant_net` = 0;
    ";
    
    $db->exec($sql_update);
    echo "<p>Mise à jour rétroactive des commissions effectuée avec succès.</p>";

} catch (Exception $e) {
    if (strpos($e->getMessage(), 'Duplicate column name') !== false) {
        echo "<h2 style='color:blue'>ℹ️ Les colonnes existent déjà.</h2>";
    } else {
        echo "<h2 style='color:red'>❌ Erreur : " . $e->getMessage() . "</h2>";
    }
}
?>
