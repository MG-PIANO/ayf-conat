<?php
// api/badge_info.php
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/cors.php';

$id = isset($_GET['id']) ? intval($_GET['id']) : 0;

if (!$id) {
    die("ID Invalide");
}

try {
    $database = new Database();
    $db = $database->getConnection();
    
    $stmt = $db->prepare("SELECT * FROM inscriptions WHERE id = :id");
    $stmt->execute([':id' => $id]);
    $participant = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$participant) {
        die("Participant non trouvé");
    }
} catch (Exception $e) {
    die("Erreur de base de données");
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Vérification Badge - AYF CONAT 2026</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: white; margin: 0; padding: 20px; display: flex; align-items: center; justify-content: center; min-height: 100vh; text-align: center; }
        .card { background: #1e293b; padding: 30px; border-radius: 20px; box-shadow: 0 10px 40px rgba(0,0,0,0.3); border: 1px solid #334155; width: 100%; max-width: 400px; }
        .status { display: inline-block; padding: 8px 20px; border-radius: 50px; font-weight: bold; margin-bottom: 20px; text-transform: uppercase; font-size: 0.8rem; }
        .status-paid { background: #059669; color: #ecfdf5; }
        .status-pending { background: #b45309; color: #fffbeb; }
        h1 { margin: 10px 0; font-size: 1.5rem; }
        p { color: #94a3b8; font-size: 1.1rem; margin: 5px 0; }
        .footer { margin-top: 30px; font-size: 0.8rem; color: #475569; }
    </style>
</head>
<body>
    <div class="card">
        <div class="status <?php echo $participant['statut_paiement'] === 'paye' ? 'status-paid' : 'status-pending'; ?>">
            <?php echo $participant['statut_paiement'] === 'paye' ? '✅ INSCRIPTION VALIDÉE' : '⏳ PAIEMENT EN ATTENTE'; ?>
        </div>
        
        <h1><?php echo htmlspecialchars($participant['prenom'] . ' ' . $participant['nom']); ?></h1>
        <p><?php echo htmlspecialchars($participant['pays_residence'] ?: ($participant['nom_pays'] ?: 'Pays non renseigné')); ?></p>
        
        <p style="margin-top: 20px; font-weight: bold; color: #38bdf8;">
            ID Participant: #<?php echo $id; ?>
        </p>

        <div class="footer">
            AYF CONAT 2026 - Brazzaville, Congo<br>
            Vérification officielle
        </div>
    </div>
</body>
</html>
