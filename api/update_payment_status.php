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
    log_debug("Mise à jour SQL : $count ligne(s) modifiée(s).");

    if ($count === 0) {
        log_debug("ATTENTION : Aucune ligne modifiée. ID '$id' inexistant ou statut déjà 'paye'.");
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
