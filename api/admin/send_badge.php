<?php
// api/admin/send_badge.php
require_once __DIR__ . '/../../vendor/autoload.php';
require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../generate_badge.php';
require_once __DIR__ . '/../send_confirmation.php';

header("Content-Type: application/json; charset=UTF-8");

$data = json_decode(file_get_contents("php://input"), true);
$id = $data['inscription_id'] ?? ($data['id'] ?? 0);

if (!$id) {
    echo json_encode(['success' => false, 'message' => 'ID manquant']);
    exit;
}

$database = new Database();
$db = $database->getConnection();

// 1. Fetch Inscription Info
$stmt = $db->prepare("SELECT * FROM inscriptions WHERE id = :id");
$stmt->execute([':id' => $id]);
$inscription = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$inscription) {
    echo json_encode(['success' => false, 'message' => 'Inscription non trouvée']);
    exit;
}

try {
    // 2. Generate Badge (or get existing)
    $badge_res = generateBadge($id);
    if (!$badge_res['success']) {
        throw new Exception($badge_res['message']);
    }

    // 3. Send Email
    $mail_params = [
        'inscription_id' => $id,
        'nom_complet' => $inscription['prenom'] . ' ' . $inscription['nom'],
        'email' => $inscription['email'] ?: $inscription['email_officiel'],
        'type_inscription' => $inscription['type_inscription'],
        'status' => 'success',
        'data' => [
            'prenom' => $inscription['prenom'],
            'nom' => $inscription['nom'],
            'pays' => $inscription['pays_residence'] ?: $inscription['nom_pays'],
            'fonction' => $inscription['fonction_fgbmfi']
        ]
    ];

    $mail_res = sendConfirmationEmail($mail_params);

    if ($mail_res['success']) {
        echo json_encode(['success' => true, 'message' => 'Badge généré et envoyé avec succès']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Badge généré mais échec envoi email: ' . $mail_res['message']]);
    }

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Erreur: ' . $e->getMessage()]);
}
?>
