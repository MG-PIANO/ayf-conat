<?php
// Fichier: conat_ayf/api/send_confirmation.php
require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/url_helper.php';
require_once __DIR__ . '/generate_badge.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;
use PHPMailer\PHPMailer\SMTP;
use Endroid\QrCode\QrCode;
use Endroid\QrCode\Writer\PngWriter;
use Endroid\QrCode\Encoding\Encoding;
use Endroid\QrCode\ErrorCorrectionLevel\ErrorCorrectionLevelHigh;

$logFile = __DIR__ . '/email_debug.log';

// Optimization for high-res logo processing and email attachments
ini_set('memory_limit', '512M');
set_time_limit(0);
// Disable error display to avoid breaking JSON response
ini_set('display_errors', 0);
error_reporting(E_ALL);

header("Content-Type: application/json; charset=UTF-8");

$config = [
    'host' => 'smtp.gmail.com',
    'username' => 'fgbmficom@gmail.com',
    'password' => 'tcea jjjy vvwl wnjt',
    'port' => 587,
    'from_email' => 'contact@fgbmficongo.org',
    'from_name' => 'AYF CONAT 2026',
    'reply_to' => 'contact@fgbmficongo.org',
    'reply_name' => 'Support AYF CONAT'
];

// ================== FONCTION DE GÉNÉRATION QR CODE (fallback) ==================
function generateQRCodeBase64($inscriptionId, $data) {
    try {
        $qrText = "AYF CONAT 2026\n";
        $qrText .= "ID: " . $inscriptionId . "\n";
        $qrText .= "Nom: " . ($data['prenom'] ?? '') . " " . ($data['nom'] ?? '') . "\n";
        $qrText .= "Pays: " . ($data['pays'] ?? '') . "\n";
        $qrText .= "Fonction: " . ($data['fonction'] ?? 'Membre') . "\n";
        $qrText .= "Entreprise: " . ($data['entreprise'] ?? 'Non spécifié');
        
        $qrCode = QrCode::create($qrText)
            ->setEncoding(new Encoding('UTF-8'))
            ->setErrorCorrectionLevel(new ErrorCorrectionLevelHigh())
            ->setSize(500)
            ->setMargin(10);
        
        $writer = new PngWriter();
        $result = $writer->write($qrCode);
        
        return base64_encode($result->getString());
    } catch (Throwable $e) {
        error_log("Erreur génération QR code: " . $e->getMessage());
        return null;
    }
}

// ================== FONCTION D'ENVOI D'EMAIL ==================
function sendConfirmationEmail($params) {
    global $config, $logFile;
    
    $nom_complet = $params['nom_complet'] ?? '';
    $email = $params['email'] ?? '';
    $inscription_id = $params['inscription_id'] ?? '';
    $type_inscription = $params['type_inscription'] ?? 'individuel';
    $qr_code_url = $params['qr_code_url'] ?? null;
    $qr_code_base64 = $params['qr_code'] ?? null;
    $status = $params['status'] ?? 'success';
    $data = $params['data'] ?? [];

    if (empty($email) || empty($nom_complet)) {
        return ['success' => false, 'message' => 'Données manquantes'];
    }

    // Générer le QR code en base64 seulement si URL non fournie et données disponibles
    if ($status === 'success' && $type_inscription === 'individuel' && empty($qr_code_url) && empty($qr_code_base64) && !empty($data)) {
        $qr_code_base64 = generateQRCodeBase64($inscription_id, $data);
    }

    // Calcul des montants
    $montant = $type_inscription === 'individuel' ? 100 : 5000;
    $total = $montant;
    $type_label = $type_inscription === 'individuel' ? 'Individuel' : 'Nation';
    $currentDate = date('d/m/Y à H:i');
    $reference = $type_inscription === 'individuel' ? "AYF-CONAT-INDIV-$inscription_id" : "AYF-CONAT-NATION-$inscription_id";

    try {
        $mail = new PHPMailer(true);
        
        $mail->isSMTP();
        $mail->Host = $config['host'];
        $mail->SMTPAuth = true;
        $mail->Username = $config['username'];
        $mail->Password = $config['password'];
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = $config['port'];
        $mail->SMTPDebug = 0; // Passer à 2 pour le débogage SMTP intense
        $mail->Timeout = 30; // Timeout de 30 secondes pour éviter de bloquer indéfiniment
        $mail->SMTPKeepAlive = false; 
        
        $mail->SMTPOptions = array(
            'ssl' => array(
                'verify_peer' => false,
                'verify_peer_name' => false,
                'allow_self_signed' => true
            )
        );
        
        $mail->CharSet = 'UTF-8';
        $mail->setFrom($config['from_email'], $config['from_name']);
        $mail->addReplyTo($config['reply_to'], $config['reply_name']);
        $mail->Sender = $config['from_email']; // Important pour le SPF
        $mail->addAddress($email, $nom_complet);
        $mail->addBCC('heroservices12@gmail.com');
        
        // Headers additionnels pour la délivrabilité
        $mail->XMailer = 'AYF-CONAT-Mailer';
        $mail->Priority = 3; // Normal
        $mail->addCustomHeader('X-Auto-Response-Suppress', 'OOF, AutoReply');
        $mail->addCustomHeader('List-Unsubscribe', '<mailto:contact@fgbmficongo.org?subject=unsubscribe>');
        $mail->MessageID = sprintf('<%s@fgbmficongo.org>', md5(uniqid(time())));

        // Database verification for payment status
        require_once __DIR__ . '/config/database.php';
        $database = new Database();
        $db = $database->getConnection();
        
        $stmt = $db->prepare("SELECT * FROM inscriptions WHERE id = :id");
        $stmt->execute([':id' => $inscription_id]);
        $inscription = $stmt->fetch(PDO::FETCH_ASSOC);
        
        $is_paid = ($inscription && $inscription['statut_paiement'] === 'paye');
        
        // LOGIC: Attach badge ONLY if PAID
        if ($is_paid && $inscription_id) {
            $badge_path = $inscription['badge_path'];
            
            // Generate badge if missing
            if (empty($badge_path)) {
                $gen_res = generateBadge($inscription_id, $db);
                if ($gen_res['success']) {
                    // Refresh data
                    $stmt->execute([':id' => $inscription_id]);
                    $inscription = $stmt->fetch(PDO::FETCH_ASSOC);
                    $badge_path = $inscription['badge_path'];
                }
            }
            
            if (!empty($badge_path)) {
                $relativePath = str_replace('/api/', '', $badge_path);
                $badge_local_path = __DIR__ . '/' . ltrim($relativePath, '/');
                
                if (file_exists($badge_local_path) && is_file($badge_local_path)) {
                    $mail->addEmbeddedImage($badge_local_path, 'badge_cid');
                    $mail->addAttachment($badge_local_path, 'BADGE_AYF_CONAT_2026.png');
                    $badgeAbsoluteUrl = getBaseUrl() . $badge_path;
                    file_put_contents($logFile, "[" . date('Y-m-d H:i:s') . "] ATTACHMENT SUCCESS: Badge attaché pour #$inscription_id\n", FILE_APPEND);
                }
            }
        } else {
            file_put_contents($logFile, "[" . date('Y-m-d H:i:s') . "] ATTACHMENT SKIP: Statut " . ($inscription['statut_paiement'] ?? 'inconnu') . " pour #$inscription_id\n", FILE_APPEND);
        }

        $mail->isHTML(true);
        
        if ($status === 'failure') {
            $mail->Subject = '❌ Échec de paiement - AYF CONAT 2026';
            $mail->Body = '<!DOCTYPE html><html><body style="font-family:sans-serif;line-height:1.6;color:#333;margin:0;padding:20px;background:#f9f9f9;"><div style="max-width:600px;margin:20px auto;background:#fff;padding:30px;border:1px solid #eee;border-radius:8px;"><h2 style="color:#e11d48;margin-top:0;">Bonjour ' . $nom_complet . ',</h2><p>Nous avons le regret de vous informer que la transaction pour votre inscription <strong>' . $reference . '</strong> n\'a pas pu être finalisée.</p><div style="background:#fff1f2;padding:15px;border-radius:6px;margin:20px 0;"><p style="margin:0;color:#9f1239;"><strong>Raison possible :</strong> Solde insuffisant ou transaction annulée par l\'utilisateur.</p></div><p>Nous vous invitons à réessayer ultérieurement ou à utiliser un autre mode de paiement.</p><hr style="border:none;border-top:1px solid #eee;margin:30px 0;"><p style="font-size:12px;color:#999;text-align:center;">AYF CONAT 2026 • Brazzaville, Congo • contact@fgbmficongo.org</p></div></body></html>';
            $mail->AltBody = "Bonjour $nom_complet,\n\nNous vous informons que votre paiement pour AYF CONAT 2026 a échoué (référence: $reference).\n\nSupport: contact@fgbmficongo.org";
        } elseif ($type_inscription === 'individuel') {
            if ($is_paid) {
                $mail->Subject = '✅ Votre badge officiel - AYF CONAT 2026';
                
                $downloadLink = isset($badgeAbsoluteUrl) 
                    ? '<div style="margin:20px 0;text-align:center;"><a href="'.$badgeAbsoluteUrl.'" style="background:#10b981;color:#fff;padding:12px 25px;text-decoration:none;border-radius:6px;font-weight:bold;display:inline-block;">⬇️ Télécharger mon Badge</a></div>'
                    : '';

                $badgeHtml = '<div style="margin:30px 0;text-align:center;"><img src="cid:badge_cid" alt="Badge" style="width:280px;border:1px solid #eee;border-radius:12px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);"></div>';
                
                $mail->Body = '<!DOCTYPE html><html><body style="font-family:sans-serif;line-height:1.6;color:#333;margin:0;padding:20px;background:#f9f9f9;"><div style="max-width:600px;margin:20px auto;background:#fff;padding:30px;border:1px solid #eee;border-radius:8px;"><h2 style="color:#059669;margin-top:0;">Félicitations ' . $nom_complet . ' !</h2><p>Nous avons le plaisir de vous confirmer que votre inscription a été validée avec succès. Vous trouverez ci-dessous ainsi qu\'en pièce jointe votre badge officiel pour l\'événement.</p>' . $badgeHtml . $downloadLink . '<div style="background:#fffbeb;border-left:4px solid #f59e0b;padding:15px;margin:20px 0;"><p style="margin:0;color:#92400e;font-size:14px;"><strong>⚠️ IMPORTANT :</strong> Ce badge n\'est pas à imprimer. Il doit être présenté sur votre téléphone le jour de l\'événement afin que notre équipe puisse vous remettre votre badge physique en présentiel.</p></div><div style="background:#f8fafc;padding:20px;border-radius:8px;margin:20px 0;"><div style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Votre Référence d\'inscription</div><div style="font-size:24px;font-weight:bold;color:#0f172a;">' . $reference . '</div></div><p style="font-size:14px;color:#475569;">Nous nous réjouissons de vous accueillir très bientôt à Brazzaville !</p><hr style="border:none;border-top:1px solid #eee;margin:30px 0;"><p style="font-size:12px;color:#999;text-align:center;">AYF CONAT 2026 • Brazzaville, Congo • contact@fgbmficongo.org</p></div></body></html>';
            } else {
                $mail->Subject = '📧 Inscription enregistrée - AYF CONAT 2026';
                $mail->Body = '<!DOCTYPE html><html><body style="font-family:sans-serif;line-height:1.6;color:#333;margin:0;padding:20px;background:#f9f9f9;"><div style="max-width:600px;margin:20px auto;background:#fff;padding:30px;border:1px solid #eee;border-radius:8px;"><h2 style="color:#1d4ed8;margin-top:0;">Bienvenue ' . $nom_complet . ' !</h2><p>Nous avons bien reçu votre demande d\'inscription. Afin de finaliser votre participation à l\'événement, nous vous invitons à procéder au règlement des frais d\'inscription.</p><div style="background:#fffbeb;border-left:4px solid #f59e0b;padding:15px;margin:20px 0;"><p style="margin:0;color:#92400e;"><strong>⏳ En attente de validation du paiement</strong><br>Votre badge officiel vous sera transmis automatiquement dès que votre paiement aura été confirmé par notre équipe.</p></div><div style="background:#f8fafc;padding:20px;border-radius:6px;"><p style="margin:0;"><strong>Référence de dossier :</strong> ' . $reference . '</p></div><hr style="border:none;border-top:1px solid #eee;margin:30px 0;"><p style="font-size:12px;color:#999;text-align:center;">AYF CONAT 2026 • Brazzaville, Congo • contact@fgbmficongo.org</p></div></body></html>';
            }
            $mail->AltBody = "Félicitations $nom_complet !\n\nVotre inscription AYF CONAT 2026 est confirmée.\nRéférence: $reference\nLieu: Brazzaville, Congo\nStatut: " . ($is_paid ? 'Payé' : 'En attente') . "\n\nSupport: contact@fgbmficongo.org";
        } else {
            $mail->Subject = '✅ Confirmation Inscription Nation - AYF CONAT 2026';
            $mail->Body = '<!DOCTYPE html><html><body style="font-family:sans-serif;line-height:1.6;color:#333;margin:0;padding:20px;background:#f9f9f9;"><div style="max-width:600px;margin:20px auto;background:#fff;padding:30px;border:1px solid #eee;border-radius:8px;"><h2 style="color:#1d4ed8;margin-top:0;">Félicitations ' . $nom_complet . ' !</h2><p>L\'inscription de votre nation a été enregistrée avec succès auprès du comité d\'organisation.</p><div style="background:#f8fafc;padding:20px;border-radius:8px;margin:20px 0;"><p style="margin:0;"><strong>Référence Nation :</strong> ' . $reference . ' / NATION</p></div><hr style="border:none;border-top:1px solid #eee;margin:30px 0;"><p style="font-size:12px;color:#999;text-align:center;">AYF CONAT 2026 • Brazzaville, Congo • contact@fgbmficongo.org</p></div></body></html>';
            $mail->AltBody = "Félicitations $nom_complet !\nRéférence: $reference / NATION\n\nSupport: contact@fgbmficongo.org";
        }

        if ($mail->send()) {
            file_put_contents($logFile, "[" . date('Y-m-d H:i:s') . "] SUCCESS: Email envoyé à $email pour #$inscription_id\n", FILE_APPEND);
            return ['success' => true, 'message' => 'Email envoyé'];
        }
        
        $errorMsg = "Erreur PHPMailer: " . $mail->ErrorInfo;
        file_put_contents($logFile, "[" . date('Y-m-d H:i:s') . "] FAIL: $errorMsg (Email: $email)\n", FILE_APPEND);
        return ['success' => false, 'message' => $errorMsg];
    } catch (Throwable $e) {
        error_log("Erreur PHPMailer: " . $e->getMessage());
        return ['success' => false, 'message' => $e->getMessage()];
    }
}

// ================== TRAITEMENT DE LA REQUÊTE (SI APPELÉ DIRECTEMENT) ==================
if (php_sapi_name() !== 'cli' && basename($_SERVER['PHP_SELF']) == 'send_confirmation.php') {
    $rawInput = file_get_contents('php://input');
    
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && !empty($rawInput)) {
        $input = json_decode($rawInput, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            $result = sendConfirmationEmail($input);
            echo json_encode($result);
        } else {
            echo json_encode(['success' => false, 'message' => 'JSON invalide']);
        }
    } else if ($_SERVER['REQUEST_METHOD'] !== 'OPTIONS') {
        echo json_encode(['success' => false, 'message' => 'Requête invalide']);
    }
}