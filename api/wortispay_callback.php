<?php
// api/wortispay_callback.php
header('Content-Type: application/json');

// Activer le logging pour le debug
$logsDir = __DIR__ . '/../logs';
if (!file_exists($logsDir)) {
    mkdir($logsDir, 0777, true);
}
ini_set('log_errors', 1);
ini_set('error_log', $logsDir . '/wortispay_webhook.log');

require_once 'config/database.php';

// Récupérer les données du webhook
$raw_input = file_get_contents('php://input');
$input = json_decode($raw_input, true);

// Robustesse : Si pas de JSON, vérifier $_POST ou $_GET
if (!$input) {
    if (!empty($_POST)) {
        $input = $_POST;
    } else if (!empty($_GET)) {
        $input = $_GET;
    }
}

// Log de la requête entrante
error_log('--- WEBHOOK WORTIS ---');
error_log('Brut: ' . $raw_input);
error_log('Décodé: ' . print_r($input, true));

if ($input) {
    $transaction_id = $input['transaction_id'] ?? '';
    $status = strtoupper($input['status'] ?? '');
    // Normalisation des statuts (Success, SUCCESS, Success., etc.)
    if (strpos($status, 'SUCCESS') !== false || $status === 'VALIDE' || $status === 'PAYE' || $status === 'TS') {
        $status = 'SUCCESS';
    }
    
    $reference = $input['reference'] ?? '';
    
    if ($reference) {
        $database = new Database();
        $db = $database->getConnection();
        
        // Extraire l'ID de l'inscription depuis la référence 
        // (ex: AYF-CONAT-INDIV-123 ou AYF-CONAT-INDIV-CARD-123)
        // On cherche le dernier groupe de chiffres dans la chaîne
        if (preg_match('/(\d+)[^\d]*$/', $reference, $matches)) {
            $inscription_id = $matches[1];
        } else {
            $inscription_id = null;
        }
        
        if ($inscription_id && is_numeric($inscription_id)) {
            // 1. Récupérer les infos de l'utilisateur pour l'email
            $stmt_user = $db->prepare("SELECT nom, prenom, email, type_inscription, nom_pays, email_officiel, nom_president_national FROM inscriptions WHERE id = :id");
            $stmt_user->execute([':id' => $inscription_id]);
            $user_data = $stmt_user->fetch();

            if ($user_data) {
                $is_card = strpos($reference, 'CARD') !== false;
                $methode = $is_card ? 'carte_bancaire' : 'mobile_money';

                // 2. Mettre à jour le statut de paiement si SUCCESS ou SUCCESSFUL
                if (in_array(strtoupper($status), ['SUCCESS', 'SUCCESSFUL', 'VALIDE', 'SUCCESS.', 'PAYE'])) {
                    $query = "UPDATE inscriptions SET statut_paiement = 'paye', 
                              transaction_id = :transaction_id, 
                              methode_paiement = :methode,
                              date_paiement = NOW() 
                              WHERE id = :id";
                    
                    $stmt = $db->prepare($query);
                    $stmt->bindParam(':transaction_id', $transaction_id);
                    $stmt->bindParam(':methode', $methode);
                    $stmt->bindParam(':id', $inscription_id);
                    $stmt->execute();
                    error_log("Paiement SUCCESS mis à jour pour l'inscription $inscription_id");

                    // Générer le badge
                    require_once 'generate_badge.php';
                    generateBadge($inscription_id);
                }

                // 3. Envoyer l'email (Success ou Failure) en incluant directement le script
                require_once 'send_confirmation.php';
                
                $email_to = ($user_data['type_inscription'] === 'nation') ? $user_data['email_officiel'] : $user_data['email'];
                $name_to = ($user_data['type_inscription'] === 'nation') ? $user_data['nom_president_national'] : ($user_data['prenom'] . ' ' . $user_data['nom']);

                $mail_params = [
                    'inscription_id' => $inscription_id,
                    'nom_complet' => $name_to,
                    'email' => $email_to,
                    'type_inscription' => $user_data['type_inscription'],
                    'status' => ($status === 'SUCCESS' ? 'success' : 'failure'),
                    'data' => [
                        'prenom' => $user_data['prenom'],
                        'nom' => $user_data['nom'],
                        'pays' => ($user_data['type_inscription'] === 'nation' ? $user_data['nom_pays'] : null)
                    ]
                ];

                $mail_res = sendConfirmationEmail($mail_params);
                
                error_log("Email ($status) déclenché en interne pour $inscription_id. Résultat: " . json_encode($mail_res));
                echo json_encode(['success' => true, 'mail_sent' => $mail_res['success']]);
            } else {
                error_log("Utilisateur non trouvé pour ID: $inscription_id");
                echo json_encode(['success' => false, 'message' => 'User not found']);
            }
        } else {
            error_log("ID d'inscription invalide extrait de la référence: $reference");
            echo json_encode(['success' => false, 'message' => 'Invalid ID']);
        }
    } else {
        error_log("Référence manquante dans le webhook");
        echo json_encode(['success' => false, 'message' => 'No reference']);
    }
} else {
    error_log("Aucune donnée JSON reçue");
}

// Répondre à Wortispay (toujours 200 OK pour accuser réception)
echo json_encode(['status' => 'received']);