<?php
/**
 * api/process_card.php
 */
// Utilisation de chemins relatifs simples
require_once 'config/database.php';
require_once 'generate_badge.php';
require_once 'send_confirmation.php';

$reference = $_GET['name'] ?? ($_GET['ref'] ?? ($_GET['reference'] ?? ''));
$transaction_id = $_GET['transid'] ?? 'WP_CARD';

$inscription_id = null;
if (is_numeric($reference)) {
    $inscription_id = intval($reference);
} else if (preg_match_all('/(\d+)/', $reference, $matches)) {
    $inscription_id = intval(end($matches[0]));
}

if ($inscription_id) {
    try {
        $database = new Database();
        $db = $database->getConnection();

        // 1. Chercher l'utilisateur
        $stmt = $db->prepare("SELECT * FROM inscriptions WHERE id = ?");
        $stmt->execute([$inscription_id]);
        $user_data = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user_data) {
            // 2. Mise à jour statut
            $db->prepare("UPDATE inscriptions SET statut_paiement = 'paye', transaction_id = ?, methode_paiement = 'carte_bancaire', date_paiement = NOW() WHERE id = ?")
                ->execute([$transaction_id, $inscription_id]);

            // 3. Montant en USD pour carte bancaire
            $is_nation = (($user_data['type_inscription'] ?? 'individuel') === 'nation');
            $montant = $is_nation ? 4672.90 : 93.46;

            // 4. Dashboard (frais de commission WortisPay de 7%)
            $comm = round($montant * 0.07, 2);
            $net = $montant - $comm;

            $db->prepare("INSERT INTO transactions_paiement (inscription_id, reference, transaction_id_wortis, nom_client, telephone, montant, devise, taux_commission, montant_commission, montant_net, methode_paiement, reseau, statut, type_inscription, ip_client, date_maj) 
                VALUES (?, ?, ?, ?, ?, ?, 'USD', 0.07, ?, ?, 'carte_bancaire', 'CB', 'reussi', ?, ?, NOW()) 
                ON DUPLICATE KEY UPDATE statut='reussi', transaction_id_wortis=VALUES(transaction_id_wortis), montant=VALUES(montant), devise='USD'")
                ->execute([
                    $inscription_id,
                    $reference,
                    $transaction_id,
                    trim($user_data['prenom'] . ' ' . $user_data['nom']),
                    $user_data['telephone_principal'] ?? '',
                    $montant,
                    $comm,
                    $net,
                    $user_data['type_inscription'] ?? 'individuel',
                    $_SERVER['REMOTE_ADDR'] ?? ''
                ]);

            // 5. Email et Badge
            generateBadge($inscription_id, $db);
            sendConfirmationEmail([
                'inscription_id' => $inscription_id,
                'nom_complet' => trim($user_data['prenom'] . ' ' . $user_data['nom']),
                'email' => $user_data['email'],
                'type_inscription' => $user_data['type_inscription'],
                'status' => 'success',
                'data' => ['prenom' => $user_data['prenom'], 'nom' => $user_data['nom']]
            ]);

            return $user_data;
        }
    } catch (Exception $e) {
        return false;
    }
}
return false;
