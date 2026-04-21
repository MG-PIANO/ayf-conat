<?php
require_once __DIR__ . '/../../vendor/autoload.php';
require_once __DIR__ . '/../cors.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

header("Content-Type: application/json; charset=UTF-8");

require_once '../config/database.php';

$headers = getallheaders();
$token = null;

if (isset($headers['Authorization'])) {
    $token = str_replace('Bearer ', '', $headers['Authorization']);
}

if (!$token) {
    echo json_encode(['success' => false, 'message' => 'Non autorisé']);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);
$id = $data['id'] ?? 0;
$type = $data['type'] ?? 'individuel';
$email = $data['email'] ?? '';

if (!$id || !$email) {
    echo json_encode(['success' => false, 'message' => 'Données manquantes']);
    exit;
}

$database = new Database();
$db = $database->getConnection();

// Récupérer les informations de l'inscription
$query = "SELECT * FROM inscriptions WHERE id = :id";
$stmt = $db->prepare($query);
$stmt->bindParam(':id', $id);
$stmt->execute();
$inscription = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$inscription) {
    echo json_encode(['success' => false, 'message' => 'Inscription non trouvée']);
    exit;
}

try {
    $mail = new PHPMailer(true);
    
    $mail->isSMTP();
    $mail->Host = 'smtp.gmail.com';
    $mail->SMTPAuth = true;
    $mail->Username = 'fgbmficom@gmail.com';
    $mail->Password = 'tcea jjjy vvwl wnjt';
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port = 587;
    
    $mail->setFrom('contact@fgbmficongo.org', 'AYF CONAT 2026');
    $mail->addAddress($email);
    
    $mail->isHTML(true);
    $mail->Subject = 'Rappel concernant votre inscription - AYF CONAT 2026';
    
    $mail->Body = "
    <html>
    <body style='font-family: Arial;'>
        <h2>AYF CONAT 2026</h2>
        <p>Bonjour {$inscription['prenom']} {$inscription['nom']},</p>
        <p>Nous vous contactons pour faire le suivi de votre inscription à l'événement AYF CONAT 2026.</p>
        <p>Référence de dossier : AYF-CONAT-" . strtoupper($type) . "-{$id}</p>
        <p>Si vous avez des questions ou si vous rencontrez des difficultés, n'hésitez pas à nous contacter à contact@fgbmficongo.org</p>
        <br>
        <p>Cordialement,<br>Le comité d'organisation AYF CONAT</p>
    </body>
    </html>
    ";
    
    $mail->send();
    
    echo json_encode(['success' => true, 'message' => 'Email envoyé avec succès']);
    
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Erreur envoi: ' . $mail->ErrorInfo]);
}
?>