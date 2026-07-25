<?php
require_once 'config/database.php';

header("Content-Type: application/json");

try {
    $database = new Database();
    $db = $database->getConnection();

    // 1. Modifier le type des colonnes pour supporter les nombres à virgule (DECIMAL)
    $db->exec("ALTER TABLE transactions_paiement MODIFY montant DECIMAL(10,2) NOT NULL");
    $db->exec("ALTER TABLE transactions_paiement MODIFY montant_commission DECIMAL(10,2) NOT NULL");
    $db->exec("ALTER TABLE transactions_paiement MODIFY montant_net DECIMAL(10,2) NOT NULL");
    
    // 2. Mettre à jour les inscriptions individuelles par carte (60748 -> 93.46)
    $stmt1 = $db->prepare("
        UPDATE transactions_paiement 
        SET montant = 93.46, devise = 'USD', montant_commission = 6.54, montant_net = 86.92
        WHERE methode_paiement = 'carte_bancaire' AND montant = 60748
    ");
    $stmt1->execute();
    $count1 = $stmt1->rowCount();

    // 3. Mettre à jour les inscriptions de type nation par carte (3037383 -> 4672.90)
    $stmt2 = $db->prepare("
        UPDATE transactions_paiement 
        SET montant = 4672.90, devise = 'USD', montant_commission = 327.10, montant_net = 4345.80
        WHERE methode_paiement = 'carte_bancaire' AND montant > 3000000
    ");
    $stmt2->execute();
    $count2 = $stmt2->rowCount();

    echo json_encode([
        'success' => true,
        'message' => "Mise a jour terminee avec succes.",
        'details' => [
            'inscriptions_individuelles_modifiees' => $count1,
            'inscriptions_nations_modifiees' => $count2
        ]
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
?>
