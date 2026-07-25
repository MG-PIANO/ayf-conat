<?php
/**
 * api/record_transaction.php
 * Enregistre une transaction de paiement dans la table transactions_paiement
 * Appelé directement par le frontend quand il détecte SUCCESS ou FAILED via polling
 */

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Méthode non autorisée']);
    exit;
}

require_once __DIR__ . '/config/database.php';

$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode(['success' => false, 'message' => 'Données invalides']);
    exit;
}

try {
    $database = new Database();
    $db = $database->getConnection();

    $inscription_id = intval($data['inscription_id'] ?? 0);
    $transaction_id = $data['transaction_id'] ?? '';
    $statut_raw     = strtolower($data['statut'] ?? 'en_attente');
    $montant        = floatval($data['montant'] ?? 0);
    $telephone      = $data['telephone'] ?? '';
    $operateur      = strtoupper($data['operateur'] ?? 'MTN');
    $reference      = $data['reference'] ?? '';
    $type_inscription = $data['type_inscription'] ?? 'individuel';

    // Normaliser le statut
    $success_variants = ['reussi', 'success', 'paye', 'valide', 'completed', 'approved', 'accepted', 'authorized', 'ts'];
    $fail_variants = ['echoue', 'failed', 'failure', 'echec', 'rejected', 'cancelled', 'declined', 'refused'];

    if (in_array($statut_raw, $success_variants)) {
        $statut = 'reussi';
        $statut_insc = 'paye';
    } elseif (in_array($statut_raw, $fail_variants)) {
        $statut = 'echoue';
        $statut_insc = 'echoue';
    } else {
        $statut = 'en_attente';
        $statut_insc = 'en_attente';
    }

    // Déterminer le réseau depuis l'opérateur ou le téléphone
    $op_upper = strtoupper($operateur);
    if ($op_upper === 'CB' || $op_upper === 'CARD' || $op_upper === 'CARTE' || strpos($op_upper, 'VISA') !== false || strpos($op_upper, 'MASTERCARD') !== false) {
        $reseau = 'CB';
        $methode_paiement = 'carte_bancaire';
    } elseif ($op_upper === 'MTN') {
        $reseau = 'MTN';
        $methode_paiement = 'mobile_money';
    } elseif ($op_upper === 'AIRTEL') {
        $reseau = 'AIRTEL';
        $methode_paiement = 'mobile_money';
    } else {
        // Fallback : analyser le numéro de téléphone
        $methode_paiement = 'mobile_money';
        $phone = preg_replace('/[^0-9]/', '', $telephone);
        if (strpos($phone, '242') === 0) $phone = substr($phone, 3);
        if (strpos($phone, '241') === 0) $phone = substr($phone, 3);
        if (strlen($phone) === 8 && in_array($phone[0], ['6','5','4'])) $phone = '0' . $phone;
        if (strpos($phone, '06') === 0) $reseau = 'MTN';
        elseif (strpos($phone, '05') === 0 || strpos($phone, '04') === 0) $reseau = 'AIRTEL';
        else $reseau = 'MTN';
    }

    $devise = $data['devise'] ?? ($methode_paiement === 'carte_bancaire' ? 'USD' : 'XAF');

    // Récupérer le nom du client depuis la table inscriptions
    $nom_client = 'Client';
    if ($inscription_id) {
        $stmt = $db->prepare("SELECT prenom, nom, montant_paiement FROM inscriptions WHERE id = ?");
        $stmt->execute([$inscription_id]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($user) {
            $nom_client = trim($user['prenom'] . ' ' . $user['nom']);
            // Utiliser le montant réel si non fourni (en XAF pour mobile, ou adapté si carte)
            if ($montant == 0 && !empty($user['montant_paiement'])) {
                if ($methode_paiement === 'carte_bancaire') {
                    $is_nation = (($user['type_inscription'] ?? 'individuel') === 'nation');
                    $montant = $is_nation ? 4672.90 : 93.46;
                } else {
                    $montant = floatval($user['montant_paiement']);
                }
            }
        }
    }

    // Vérifier si cette transaction existe déjà
    $check = $db->prepare("SELECT id FROM transactions_paiement WHERE reference = ? OR (inscription_id = ? AND transaction_id_wortis = ?)");
    $check->execute([$reference, $inscription_id, $transaction_id]);
    $existing = $check->fetch(PDO::FETCH_ASSOC);

    // --- Calcul des commissions ---
    $taux_commission = ($methode_paiement === 'carte_bancaire') ? 0.07 : 0.05;
    $montant_commission = round($montant * $taux_commission, 2);
    $montant_net = round($montant - $montant_commission, 2);

    if ($existing) {
        // Mettre à jour le statut si changé
        $upd = $db->prepare("UPDATE transactions_paiement SET statut = ?, transaction_id_wortis = ?, montant = ?, devise = ?, taux_commission = ?, montant_commission = ?, montant_net = ?, date_maj = NOW() WHERE id = ?");
        $upd->execute([$statut, $transaction_id, $montant, $devise, $taux_commission, $montant_commission, $montant_net, $existing['id']]);
        $action = 'updated';
    } else {
        // Créer la nouvelle entrée
        $ins = $db->prepare("
            INSERT INTO transactions_paiement 
            (inscription_id, reference, transaction_id_wortis, nom_client, telephone, montant, devise, taux_commission, montant_commission, montant_net, methode_paiement, reseau, statut, type_inscription, ip_client)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $ins->execute([
            $inscription_id,
            $reference,
            $transaction_id,
            $nom_client,
            $telephone,
            $montant,
            $devise,
            $taux_commission,
            $montant_commission,
            $montant_net,
            $methode_paiement,
            $reseau,
            $statut,
            $type_inscription,
            $_SERVER['REMOTE_ADDR'] ?? ''
        ]);
        $action = 'created';
    }

    // Mettre à jour aussi la table inscriptions
    if ($inscription_id && $statut !== 'en_attente') {
        $db->prepare("UPDATE inscriptions SET statut_paiement = ?, transaction_id = ?, methode_paiement = ? WHERE id = ?")
           ->execute([$statut_insc, $transaction_id, $methode_paiement, $inscription_id]);
    }

    echo json_encode([
        'success' => true,
        'action' => $action,
        'statut' => $statut,
        'reseau' => $reseau
    ]);

} catch (Exception $e) {
    error_log('ERREUR record_transaction: ' . $e->getMessage());
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
