<?php
require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../cors.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;
use PHPMailer\PHPMailer\SMTP;

header("Content-Type: application/json; charset=UTF-8");

// Configuration SMTP (basée sur votre exemple qui fonctionne)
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

// Récupérer les données POST
$input = json_decode(file_get_contents('php://input'), true);

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !$input) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Requête invalide']);
    exit;
}

$nom_complet = $input['nom_complet'] ?? '';
$email = $input['email'] ?? '';
$inscription_id = $input['inscription_id'] ?? '';
$type_inscription = $input['type_inscription'] ?? 'individuel';

if (empty($email) || empty($nom_complet)) {
    echo json_encode(['success' => false, 'message' => 'Données manquantes']);
    exit;
}

// Calcul des montants
$montant = $type_inscription === 'individuel' ? 100 : 5000;
$frais = $montant * 0.05;
$total = $montant + $frais;

// Calculer les variables pour le template
$type_label = $type_inscription === 'individuel' ? 'Individuel' : 'Nation';
$currentYear = date('Y');
$currentDate = date('d/m/Y à H:i');

try {
    $mail = new PHPMailer(true);
    
    // Configuration SMTP (identique à votre exemple fonctionnel)
    $mail->isSMTP();
    $mail->Host = $config['host'];
    $mail->SMTPAuth = true;
    $mail->Username = $config['username'];
    $mail->Password = $config['password'];
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS; // STARTTLS au lieu de SMTPS
    $mail->Port = $config['port'];
    
    // Configuration générale
    $mail->CharSet = 'UTF-8';
    $mail->setFrom($config['from_email'], $config['from_name']);
    $mail->addReplyTo($config['reply_to'], $config['reply_name']);
    
    // Destinataires
    $mail->addAddress($email, $nom_complet);
    $mail->addBCC('admin@conat-ayf.com'); // Copie cachée pour vous

    // Contenu de l'email
    $mail->isHTML(true);
    $mail->Subject = 'CONFIRMATION de votre inscription à l\'AYF CONAT 2026';
    
    // Template HTML amélioré
    $mail->Body = <<<HTML
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Confirmation d'inscription AYF CONAT</title>
    <style>
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            margin: 0;
            padding: 0;
            background-color: #f5f8ff;
        }
        .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background: white;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .header { 
            background: linear-gradient(135deg, #0066cc, #0052a3); 
            color: white; 
            padding: 30px 20px; 
            text-align: center; 
        }
        .content { 
            padding: 40px 30px; 
            background: white;
        }
        .reference-box { 
            text-align: center; 
            margin: 30px 0; 
            padding: 25px;
            background: linear-gradient(135deg, #f8f9fa, #e9ecef);
            border-radius: 10px;
            border: 2px dashed #0066cc;
        }
        .reference-code { 
            font-size: 38px; 
            font-weight: bold; 
            color: #0066cc; 
            letter-spacing: 6px; 
            font-family: 'Courier New', monospace;
            margin: 15px 0;
        }
        .info-card {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
            border-left: 4px solid #28a745;
        }
        .info-card div {
            margin: 10px 0;
            padding: 8px 0;
            border-bottom: 1px solid #e9ecef;
        }
        .info-card div:last-child {
            border-bottom: none;
        }
        .warning { 
            background: #fff3cd; 
            border-left: 4px solid #ffc107; 
            padding: 15px; 
            margin: 20px 0; 
            border-radius: 4px;
        }
        .footer { 
            text-align: center; 
            margin-top: 30px; 
            padding-top: 20px; 
            border-top: 1px solid #e9ecef; 
            color: #666; 
            font-size: 12px; 
        }
        .contact-link {
            color: #0066cc;
            text-decoration: none;
            font-weight: bold;
        }
        .contact-link:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2 style="margin: 0; font-weight: 600;">AYF CONAT</h2>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Confirmation d'inscription</p>
        </div>
        
        <div class="content">
            <h3 style="color: #0052a3; margin-bottom: 10px;">Félicitations $nom_complet !</h3>
            
            <p>Votre inscription pour l'événement AYF CONAT 2026 (African Youth Festival & Convention Nationale) a été enregistrée avec succès.</p>
            
            <div class="reference-box">
                <div style="font-size: 16px; color: #666; margin-bottom: 10px;">Votre numéro de référence :</div>
                <div class="reference-code">AYF-CONAT-$inscription_id</div>
                <div style="font-size: 14px; color: #666; margin-top: 10px;">
                    Conservez ce numéro pour toute communication
                </div>
            </div>
            
            <div class="info-card">
                <h4 style="margin-top: 0; color: #0052a3;">📋 Détails de votre inscription</h4>
                <div>
                    <strong>Type d'inscription :</strong> 
                    $type_label
                </div>
                <div>
                    <strong>Montant inscription :</strong> $montant $
                </div>
                <div>
                    <strong>Frais de traitement (5%) :</strong> $frais $
                </div>
                <div style="font-weight: bold; color: #28a745;">
                    <strong>Total payé :</strong> $total $
                </div>
                <div>
                    <strong>Date d'inscription :</strong> $currentDate
                </div>
            </div>
            
            <div class="warning">
                <strong>⏱️ Prochaines étapes :</strong><br><br>
                1. <strong>Vérification du paiement</strong> : Notre équipe validera manuellement votre preuve de paiement (24-48h)<br>
                2. <strong>Confirmation définitive</strong> : Vous recevrez un email de validation<br>
                3. <strong>Informations logistiques</strong> : Tous les détails pratiques vous seront envoyés<br><br>
                
                <strong>📧 Contact :</strong> <a href="mailto:contact@fgbmficongo.org" class="contact-link">contact@fgbmficongo.org</a>
            </div>
            
            <p style="margin-top: 30px;">
                Cordialement,<br>
                <strong>L'équipe AYF CONAT</strong><br>
                <small>African Youth Festival & Convention Nationale</small>
            </p>
        </div>
        
        <div class="footer">
            <p>© $currentYear AYF CONAT - Tous droits réservés</p>
            <p>Cet email a été envoyé automatiquement, merci de ne pas y répondre.</p>
        </div>
    </div>
</body>
</html>
HTML;
    
    // Version texte simple
    $mail->AltBody = "FÉLICITATIONS $nom_complet !

Votre inscription CONAT AYF est confirmée.

📌 DÉTAILS DE VOTRE INSCRIPTION
• Numéro de référence : CONAT-$inscription_id
• Type d'inscription : $type_label
• Montant inscription : $montant $
• Frais de traitement : $frais $
• Total payé : $total $
• Date d'inscription : $currentDate

⏱️ PROCHAINES ÉTAPES
1. Notre équipe validera manuellement votre preuve de paiement (24-48h)
2. Vous recevrez un email de validation définitive
3. Tous les détails pratiques vous seront envoyés

📧 Contact : contact@fgbmficongo.org

Conservez ce numéro de référence pour toute communication.

L'équipe CONAT AYF
Congrès National des Togolais de l'Afrique et de la France
© $currentYear CONAT AYF - Tous droits réservés";

    // Envoi
    if ($mail->send()) {
        error_log("✅ Email CONAT envoyé à: $email - Réf: CONAT-$inscription_id - Type: $type_label");
        echo json_encode([
            'success' => true, 
            'message' => 'Email de confirmation envoyé avec succès.',
            'reference' => "CONAT-$inscription_id"
        ]);
    } else {
        error_log("❌ Échec envoi email CONAT à: $email");
        echo json_encode([
            'success' => false, 
            'message' => 'L\'email n\'a pas pu être envoyé. Erreur SMTP.'
        ]);
    }
    
} catch (Exception $e) {
    error_log("❌ Erreur PHPMailer CONAT: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false, 
        'message' => "Erreur serveur: " . $e->getMessage()
    ]);
}
?>