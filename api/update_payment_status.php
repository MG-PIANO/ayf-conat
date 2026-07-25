<?php
/**
 * api/update_payment_status.php
 * Version robuste avec journalisation des erreurs pour debogage.
 */

// 1. Configuration des erreurs pour le log
ini_set('display_errors', 0);
error_reporting(E_ALL);
$logFile = __DIR__ . '/debug_update.log';

function log_debug($msg) {
    global $logFile;
    file_put_contents($logFile, "[" . date('Y-m-d H:i:s') . "] " . $msg . "\n", FILE_APPEND);
}

// 2. Gestion manuelle du CORS (plus robuste que l'inclusion)
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

log_debug("Requête reçue : " . file_get_contents("php://input"));

try {
    require_once __DIR__ . '/config/database.php';
    require_once __DIR__ . '/generate_badge.php';

    $database = new Database();
    $db = $database->getConnection();

    $data = json_decode(file_get_contents("php://input"));

    if (empty($data->inscription_id)) {
        throw new Exception("ID Inscription manquant");
    }

    $id = $data->inscription_id;
    $transId = $data->transaction_id ?? 'DIRECT_MOBILE';

    log_debug("Tentative mise à jour pour ID: $id");

    // Étape A : Mise à jour DB
    $query = "UPDATE inscriptions SET 
                statut_paiement = 'paye', 
                transaction_id = :tid, 
                methode_paiement = :methode,
                date_paiement = NOW() 
              WHERE id = :id";

    $stmt = $db->prepare($query);
    $stmt->execute([
        ':id' => $id,
        ':tid' => $transId,
        ':methode' => 'WORTIS_MOMO_CARD'
    ]);

    $count = $stmt->rowCount();
    log_debug("Mise à jour SQL inscriptions : $count ligne(s) modifiée(s).");

    // Étape A2 : Mise à jour de la table transactions_paiement (Dashboard de transfert)
    try {
        log_debug("Mise à jour de la table transactions_paiement...");
        
        // Déterminer le réseau et la méthode depuis le transaction_id ou le type
        $isCard = (strpos($transId, 'WP_CARD') !== false || strpos($transId, 'VISA') !== false || strpos($transId, 'MASTERCARD') !== false || strpos($transId, 'CB') !== false);
        $reseau = $isCard ? 'CB' : 'MTN'; // Défaut MTN si pas spécifié
        $methode = $isCard ? 'carte_bancaire' : 'mobile_money';
        $taux_commission = $isCard ? 0.07 : 0.05;

        // Récupérer les infos de l'utilisateur pour la transaction
        $stmt_u = $db->prepare("SELECT prenom, nom, telephone_principal, montant_paiement, type_inscription FROM inscriptions WHERE id = ?");
        $stmt_u->execute([$id]);
        $u = $stmt_u->fetch(PDO::FETCH_ASSOC);
        
        if ($u) {
            $nom_client = trim(($u['prenom'] ?? '') . ' ' . ($u['nom'] ?? ''));
            $is_nation = (($u['type_inscription'] ?? 'individuel') === 'nation');
            if ($isCard) {
                $montant = $is_nation ? 4672.90 : 93.46;
                $devise = 'USD';
            } else {
                $montant = floatval($u['montant_paiement'] ?? 0);
                if ($montant == 0) {
                    $montant = $is_nation ? 3250000 : 65000;
                }
                $devise = 'XAF';
            }
            $comm = round($montant * $taux_commission, 2);
            $net = $montant - $comm;
            $ref = $isCard ? "AYF-CARD-$id" : "AYF-MOMO-$id";

            // Vérifier si une transaction existe déjà pour cette inscription pour éviter les doublons et l'écrasement du montant
            $stmt_check = $db->prepare("SELECT id, montant FROM transactions_paiement WHERE inscription_id = ? AND transaction_id_wortis = ?");
            $stmt_check->execute([$id, $transId]);
            $existing_trans = $stmt_check->fetch(PDO::FETCH_ASSOC);

            if ($existing_trans) {
                // Mettre à jour uniquement si le montant existant est 0
                if (floatval($existing_trans['montant']) == 0) {
                    $stmt_upd = $db->prepare("UPDATE transactions_paiement SET statut='reussi', montant=?, devise=?, montant_commission=?, montant_net=?, date_maj=NOW() WHERE id=?");
                    $stmt_upd->execute([$montant, $devise, $comm, $net, $existing_trans['id']]);
                } else {
                    // Mettre juste à jour le statut sans toucher au montant
                    $stmt_upd = $db->prepare("UPDATE transactions_paiement SET statut='reussi', date_maj=NOW() WHERE id=?");
                    $stmt_upd->execute([$existing_trans['id']]);
                }
            } else {
                $stmt_trans = $db->prepare("
                    INSERT INTO transactions_paiement 
                    (inscription_id, reference, transaction_id_wortis, nom_client, telephone, montant, devise, taux_commission, montant_commission, montant_net, methode_paiement, reseau, statut, type_inscription, date_maj) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'reussi', ?, NOW())
                ");
                $stmt_trans->execute([
                    $id, $ref, $transId, $nom_client, $u['telephone_principal'] ?? '', $montant, $devise, 
                    $taux_commission, $comm, $net, $methode, $reseau, $u['type_inscription'] ?? 'individuel'
                ]);
            }
            log_debug("Table transactions_paiement mise à jour.");
        }
    } catch (Exception $e_trans) {
        log_debug("Erreur non-critique transactions_paiement: " . $e_trans->getMessage());
        // On continue même si l'enregistrement de la transaction échoue
    }

    if ($count === 0) {
        log_debug("ATTENTION : Aucune ligne modifiée dans inscriptions. ID '$id' inexistant ou statut déjà 'paye'.");
    }

    log_debug("Génération du badge...");

    // Étape B : Génération Badge
    $badge_res = generateBadge($id, $db);
    log_debug("Résultat badge : " . json_encode($badge_res));

    // Étape C : Envoi de l'e-mail de confirmation
    if ($badge_res['success']) {
        log_debug("Préparation de l'envoi de l'e-mail...");
        require_once __DIR__ . '/send_confirmation.php';
        
        // Récupérer les infos nécessaires pour l'email si non présentes
        $stmt = $db->prepare("SELECT nom, prenom, email, type_inscription, qr_code_path FROM inscriptions WHERE id = :id");
        $stmt->execute([':id' => $id]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user) {
            $email_params = [
                'inscription_id' => $id,
                'nom_complet' => $user['prenom'] . ' ' . $user['nom'],
                'email' => $user['email'],
                'type_inscription' => $user['type_inscription'],
                'status' => 'success',
                'qr_code_url' => $user['qr_code_path']
            ];
            
            $email_res = sendConfirmationEmail($email_params);
            log_debug("Résultat envoi email : " . json_encode($email_res));
        } else {
            log_debug("ERREUR : Impossible de trouver l'utilisateur pour l'envoi de l'email.");
        }
    }

    echo json_encode([
        "success" => true,
        "message" => "Confirmation réussie et badge généré",
        "badge" => $badge_res['success'] ?? false,
        "email_sent" => $email_res['success'] ?? false
    ]);

} catch (Throwable $e) {
    log_debug("FALAL ERROR : " . $e->getMessage() . " in " . $e->getFile() . " line " . $e->getLine());
    http_response_code(200); // On renvoie 200 pour éviter le blocage CORS 500, mais avec success: false
    echo json_encode([
        "success" => false, 
        "message" => $e->getMessage(),
        "trace" => $e->getLine()
    ]);
}
