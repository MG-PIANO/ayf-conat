<?php
// Fichier: conat_ayf/api/send_confirmation.php
require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/url_helper.php';
require_once __DIR__ . '/generate_badge.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;
use PHPMailer\PHPMailer\SMTP;

function sendConfirmationEmail($params)
{
    // CONFIGURATION BREVO SMTP
    $config = [
        'host' => 'smtp-relay.brevo.com',
        'username' => 'b19572001@smtp-brevo.com',
        'password' => getenv('SMTP_PASSWORD') ?: 'REMPLACER_PAR_VOTRE_MOT_DE_PASSE_BREVO',
        'port' => 587,
        'from_email' => 'ayfconat@fgbmficongo.org',
        'from_name' => 'AYF CONAT 2026',
        'reply_to' => 'ayfconat@fgbmficongo.org'
    ];

    $nom_complet = $params['nom_complet'] ?? '';
    $email = $params['email'] ?? '';
    $inscription_id = $params['inscription_id'] ?? '';
    $type_inscription = $params['type_inscription'] ?? 'individuel';
    $status = $params['status'] ?? 'success';

    if (empty($email) || empty($nom_complet)) {
        return ['success' => false, 'message' => 'Données manquantes'];
    }

    $reference = $type_inscription === 'individuel' ? "AYF-CONAT-INDIV-$inscription_id" : "AYF-CONAT-NATION-$inscription_id";

    try {
        $mail = new PHPMailer(true);
        $mail->isSMTP();
        $mail->Host = $config['host'];
        $mail->SMTPAuth = true;
        $mail->Username = $config['username'];
        $mail->Password = $config['password'];
        $mail->AuthType = 'LOGIN';
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = $config['port'];

        // Ajout pour contourner le problème de certificat SSL en local sous WAMP
        $mail->SMTPOptions = array(
            'ssl' => array(
                'verify_peer' => false,
                'verify_peer_name' => false,
                'allow_self_signed' => true
            )
        );
        $mail->CharSet = 'UTF-8';
        $mail->Hostname = 'fgbmficongo.org';

        $mail->setFrom($config['from_email'], $config['from_name']);
        $mail->addAddress($email, $nom_complet);
        $mail->addReplyTo($config['reply_to'], $config['from_name']);

        // Vérification du badge
        require_once __DIR__ . '/config/database.php';
        $database = new Database();
        $db = $database->getConnection();

        $stmt = $db->prepare("SELECT badge_path, statut_paiement, pass_type FROM inscriptions WHERE id = :id");
        $stmt->execute([':id' => $inscription_id]);
        $inscription = $stmt->fetch(PDO::FETCH_ASSOC);

        $is_paid = ($inscription && ($inscription['statut_paiement'] ?? '') === 'paye');
        $is_free = ($inscription && ($inscription['pass_type'] ?? '') === 'gratuit');
        $should_send_badge = ($is_paid || $is_free);

        if ($should_send_badge) {
            $badge_path = $inscription['badge_path'] ?? '';
            if (!empty($badge_path)) {
                $relativePath = str_replace('/api/', '', $badge_path);
                $badge_local_path = __DIR__ . '/' . ltrim($relativePath, '/');
                if (file_exists($badge_local_path)) {
                    $mail->addAttachment($badge_local_path, 'Badge-AYF-CONAT.png');
                }
            }
        }

        $mail->isHTML(true);

        if ($status === 'failure') {
            $mail->Subject = 'Probleme de paiement - AYF CONAT';
            $mail->Body = '<div style="font-family:sans-serif;padding:20px;"><h2>Bonjour ' . $nom_complet . ',</h2><p>Il y a eu un souci avec votre paiement. Merci de nous contacter.</p></div>';
            $mail->AltBody = "Bonjour $nom_complet,\n\nIl y a eu un souci avec votre paiement pour l'AYF CONAT 2026. Merci de nous contacter pour résoudre ce problème.";
        } elseif ($should_send_badge) {
            $mail->Subject = 'Badge AYF CONAT 2026 - ' . $nom_complet;
            $mail->Body = '<!DOCTYPE html><html><body style="font-family:sans-serif;line-height:1.6;color:#333;margin:0;padding:20px;background:#f9f9f9;">
                <div style="max-width:600px;margin:20px auto;background:#fff;padding:30px;border:1px solid #eee;border-radius:12px;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
                    <h2 style="color:#059669;margin-top:0;text-align:center;">Confirmation d\'inscription</h2>
                    <p style="text-align:center;">Bonjour ' . $nom_complet . ',<br>Votre inscription a été validée. Vous trouverez votre badge officiel joint à cet e-mail.</p>
                    <div style="background:#f8fafc;padding:20px;border-radius:8px;text-align:center;margin:20px 0;">
                        <div style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px;">Référence</div>
                        <div style="font-size:24px;font-weight:bold;color:#0f172a;">' . $reference . '</div>
                    </div>
                    <p style="text-align:center;">Veuillez conserver ce badge sur votre téléphone pour l\'accès à l\'événement.</p>
                    <hr style="border:none;border-top:1px solid #eee;margin:30px 0;">
                    <p style="font-size:11px;color:#666;text-align:center;">Comité d\'Organisation AYF CONAT 2026<br>Brazzaville, République du Congo<br>Support et contact : contact@fgbmficongo.org</p>
                </div>
            </body></html>';

            $mail->AltBody = "Bonjour $nom_complet,\n\nVotre inscription à l'AYF CONAT 2026 est confirmée. Référence: $reference\n\nVotre badge officiel est joint à cet e-mail. Veuillez le conserver pour l'accès à l'événement.\n\nComité d'Organisation AYF CONAT 2026 - Brazzaville, Congo - contact@fgbmficongo.org";
        } else {
            $mail->Subject = 'Inscription recue - AYF CONAT 2026';
            $mail->Body = '<div style="font-family:sans-serif;padding:30px;background:#fff;border-radius:12px;border:1px solid #eee;max-width:600px;margin:0 auto;">
                <h2 style="color:#1d4ed8;">Inscription enregistrée</h2>
                <p>Bonjour ' . $nom_complet . ', nous avons bien reçu votre inscription (Réf: ' . $reference . ').</p>
                <p>Votre badge vous sera envoyé dès confirmation de votre paiement.</p>
            </div>';

            $mail->AltBody = "Bonjour $nom_complet,\n\nNous avons bien reçu votre inscription pour l'AYF CONAT 2026 (Réf: $reference). Votre badge vous sera envoyé après confirmation du paiement.";
        }

        if ($mail->send()) {
            return ['success' => true, 'message' => 'Email envoyé via SendGrid (Expéditeur Validé)'];
        }
        return ['success' => false, 'message' => $mail->ErrorInfo];
    } catch (Exception $e) {
        return ['success' => false, 'message' => $e->getMessage()];
    }
}

// Exécution directe
if (php_sapi_name() !== 'cli' && basename($_SERVER['PHP_SELF']) == 'send_confirmation.php') {
    header("Content-Type: application/json; charset=UTF-8");
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true);
        if ($input) {
            echo json_encode(sendConfirmationEmail($input));
        }
    }
}