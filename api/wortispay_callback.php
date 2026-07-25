<?php
// api/wortispay_callback.php
header('Content-Type: application/json');

// Logging
$logsDir = __DIR__ . '/../logs';
if (!file_exists($logsDir)) mkdir($logsDir, 0777, true);
ini_set('log_errors', 1);
ini_set('error_log', $logsDir . '/wortispay_webhook.log');

require_once 'config/database.php';

// Récupérer les données du webhook
$raw_input = file_get_contents('php://input');
$input = json_decode($raw_input, true);

if (!$input) {
    if (!empty($_POST)) $input = $_POST;
    else if (!empty($_GET)) $input = $_GET;
}

error_log('--- WEBHOOK WORTIS (' . $_SERVER['REQUEST_METHOD'] . ') ---');
error_log('Brut: ' . $raw_input);

if (!$input) {
    error_log("Aucune donnée JSON reçue");
    echo json_encode(['status' => 'received', 'note' => 'no_data']);
    exit;
}

$database = new Database();
$db = $database->getConnection();

$transaction_id = $input['transaction_id'] ?? ($input['id'] ?? '');
$raw_status     = strtoupper($input['status'] ?? '');
$reference      = $input['reference'] ?? ($input['ref'] ?? '');
$montant        = floatval($input['amount'] ?? ($input['montant'] ?? 0));
$telephone_raw  = $input['phone'] ?? ($input['telephone'] ?? ($input['msisdn'] ?? ''));

// Normaliser statut
$success_variants = ['SUCCESS', 'VALIDE', 'PAYE', 'TS', 'SUCCESSFUL', 'COMPLETED', 'APPROVED', 'ACCEPTED', 'AUTHORIZED'];
$fail_variants = ['FAILED', 'FAILURE', 'ECHOUE', 'ECHEC', 'REJECTED', 'CANCELLED', 'DECLINED', 'REFUSED'];

if (strpos($raw_status, 'SUCCESS') !== false || in_array($raw_status, $success_variants)) {
    $statut_wortis = 'SUCCESS';
    $statut_db     = 'reussi';
    $statut_insc   = 'paye';
} elseif (strpos($raw_status, 'FAIL') !== false || strpos($raw_status, 'ERROR') !== false || in_array($raw_status, $fail_variants)) {
    $statut_wortis = 'FAILED';
    $statut_db     = 'echoue';
    $statut_insc   = 'echoue';
} else {
    $statut_wortis = 'PENDING';
    $statut_db     = 'en_attente';
    $statut_insc   = 'en_attente';
}

// Détecter méthode et réseau
$is_card = (strpos($reference, 'CARD') !== false || strpos($raw_status, 'CB') !== false || ($montant > 0 && empty($telephone_raw)));
$methode = $is_card ? 'carte_bancaire' : 'mobile_money';
$devise = $is_card ? 'USD' : 'XAF';

// Détecter réseau depuis le téléphone
$reseau = 'INCONNU';
if ($is_card) {
    $reseau = 'CB';
} else {
    $phone = preg_replace('/[^0-9]/', '', $telephone_raw);
    if (strpos($phone, '242') === 0) $phone = substr($phone, 3);
    if (strpos($phone, '241') === 0) $phone = substr($phone, 3);
    if (strlen($phone) === 8 && in_array($phone[0], ['6','5','4'])) $phone = '0' . $phone;
    if (strpos($phone, '06') === 0) $reseau = 'MTN';
    elseif (strpos($phone, '05') === 0 || strpos($phone, '04') === 0) $reseau = 'AIRTEL';
    else $reseau = 'MTN'; // Défaut Congo
}

// Extraire l'inscription_id depuis la référence
$inscription_id = null;
if ($reference && preg_match('/(\d+)[^\d]*$/', $reference, $matches)) {
    $inscription_id = intval($matches[1]);
}

// Récupérer infos de l'inscription
$user_data = null;
$nom_client = 'Client inconnu';
$type_inscription = 'individuel';

if ($inscription_id) {
    $stmt_user = $db->prepare("SELECT nom, prenom, email, type_inscription, nom_pays, telephone_principal, montant_paiement, email_officiel, nom_president_national FROM inscriptions WHERE id = :id");
    $stmt_user->execute([':id' => $inscription_id]);
    $user_data = $stmt_user->fetch(PDO::FETCH_ASSOC);

    if ($user_data) {
        $nom_client = trim($user_data['prenom'] . ' ' . $user_data['nom']);
        $type_inscription = $user_data['type_inscription'];
        // Utiliser le montant de l'inscription si pas fourni par le callback (ajusté si c'est une carte)
        if ($montant == 0 && !empty($user_data['montant_paiement'])) {
            if ($is_card) {
                $montant = ($type_inscription === 'nation') ? 4672.90 : 93.46;
            } else {
                $montant = floatval($user_data['montant_paiement']);
            }
        }
        // Utiliser le téléphone de l'inscription si pas fourni
        if (empty($telephone_raw) && !empty($user_data['telephone_principal'])) {
            $telephone_raw = $user_data['telephone_principal'];
            // Recalculer réseau avec le vrai téléphone
            if (!$is_card) {
                $phone = preg_replace('/[^0-9]/', '', $telephone_raw);
                if (strpos($phone, '242') === 0) $phone = substr($phone, 3);
                if (strlen($phone) === 8 && in_array($phone[0], ['6','5','4'])) $phone = '0' . $phone;
                if (strpos($phone, '06') === 0) $reseau = 'MTN';
                elseif (strpos($phone, '05') === 0 || strpos($phone, '04') === 0) $reseau = 'AIRTEL';
            }
        }
    }
}

// =====================================================
// ENREGISTRER dans la table transactions_paiement
// =====================================================
try {
    // Vérifier si cette référence existe déjà
    $check = $db->prepare("SELECT id, statut FROM transactions_paiement WHERE reference = ?");
    $check->execute([$reference]);
    $existing = $check->fetch(PDO::FETCH_ASSOC);

    // --- Calcul des commissions ---
    $taux_commission = ($methode === 'carte_bancaire') ? 0.07 : 0.05;
    $montant_commission = round($montant * $taux_commission, 2);
    $montant_net = round($montant - $montant_commission, 2);

    if ($existing) {
        // Mettre à jour si statut a changé
        // IMPORTANT: Ne pas écraser un statut 'reussi' par 'en_attente' (sécurité contre les callbacks lents ou erronés)
        if ($existing['statut'] !== $statut_db && !($existing['statut'] === 'reussi' && $statut_db === 'en_attente')) {
            $upd = $db->prepare("UPDATE transactions_paiement SET statut = ?, transaction_id_wortis = ?, montant = ?, devise = ?, taux_commission = ?, montant_commission = ?, montant_net = ?, donnees_brutes = ?, date_maj = NOW() WHERE reference = ?");
            $upd->execute([$statut_db, $transaction_id, $montant, $devise, $taux_commission, $montant_commission, $montant_net, $raw_input, $reference]);
            error_log("Transaction mise à jour: $reference → $statut_db");
        }
    } else {
        // Insérer nouvelle transaction
        $ins = $db->prepare("
            INSERT INTO transactions_paiement 
            (inscription_id, reference, transaction_id_wortis, nom_client, telephone, montant, devise, taux_commission, montant_commission, montant_net, methode_paiement, reseau, statut, type_inscription, ip_client, donnees_brutes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $ins->execute([
            $inscription_id,
            $reference,
            $transaction_id,
            $nom_client,
            $telephone_raw,
            $montant,
            $devise,
            $taux_commission,
            $montant_commission,
            $montant_net,
            $methode,
            $reseau,
            $statut_db,
            $type_inscription,
            $_SERVER['REMOTE_ADDR'] ?? '',
            $raw_input
        ]);
        error_log("Nouvelle transaction enregistrée: $reference | $statut_db | $montant | $reseau");
    }
} catch (Exception $e) {
    error_log("ERREUR insertion transaction: " . $e->getMessage());
}

// =====================================================
// METTRE À JOUR la table inscriptions
// =====================================================
if ($inscription_id && $user_data) {
    try {
        if ($statut_wortis === 'SUCCESS') {
            $db->prepare("UPDATE inscriptions SET statut_paiement = 'paye', transaction_id = ?, methode_paiement = ?, date_paiement = NOW() WHERE id = ?")->execute([$transaction_id, $methode, $inscription_id]);
            error_log("Inscription $inscription_id → payée");

            require_once 'generate_badge.php';
            generateBadge($inscription_id);

        } elseif ($statut_wortis === 'FAILED') {
            $db->prepare("UPDATE inscriptions SET statut_paiement = 'echoue', transaction_id = ?, methode_paiement = ? WHERE id = ?")->execute([$transaction_id, $methode, $inscription_id]);
            error_log("Inscription $inscription_id → échouée");
        }
    } catch (Exception $e) {
        error_log("ERREUR mise à jour inscription: " . $e->getMessage());
    }

    // Envoyer email de confirmation
    try {
        require_once 'send_confirmation.php';
        $email_to = ($type_inscription === 'nation') ? $user_data['email_officiel'] : $user_data['email'];
        $name_to  = ($type_inscription === 'nation') ? $user_data['nom_president_national'] : $nom_client;

        $mail_res = sendConfirmationEmail([
            'inscription_id'   => $inscription_id,
            'nom_complet'      => $name_to,
            'email'            => $email_to,
            'type_inscription' => $type_inscription,
            'status'           => ($statut_wortis === 'SUCCESS' ? 'success' : 'failure'),
            'data'             => ['prenom' => $user_data['prenom'], 'nom' => $user_data['nom']]
        ]);
        error_log("Email envoyé pour inscription $inscription_id: " . json_encode($mail_res));
    } catch (Exception $e) {
        error_log("ERREUR email: " . $e->getMessage());
    }
}

echo json_encode(['status' => 'received', 'statut' => $statut_db, 'reseau' => $reseau]);
?>