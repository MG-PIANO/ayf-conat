<?php
// Fichier: conat_ayf/api/generate_qr.php
// NE RIEN METTRE AVANT CETTE LIGNE

require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/url_helper.php';
require_once __DIR__ . '/config/database.php';

// Désactiver l'affichage des erreurs
ini_set('display_errors', 0);
error_reporting(E_ALL);

// Nettoyer tout buffer de sortie
if (ob_get_level()) ob_end_clean();

// Content-Type
header('Content-Type: application/json');

// Vérifier vendor
if (!file_exists(__DIR__ . '/../vendor/autoload.php')) {
    echo json_encode(['success' => false, 'message' => 'Vendor manquant. Exécutez: composer install']);
    exit;
}

require_once __DIR__ . '/../vendor/autoload.php';

use Endroid\QrCode\QrCode;
use Endroid\QrCode\Writer\PngWriter;
use Endroid\QrCode\Encoding\Encoding;
use Endroid\QrCode\ErrorCorrectionLevel\ErrorCorrectionLevelHigh;

// Lire l'input
$input = json_decode(file_get_contents('php://input'), true);
$inscriptionId = $input['inscription_id'] ?? ($_GET['id'] ?? ($_GET['inscription_id'] ?? 0));
$data = $input['data'] ?? null;
$saveToFile = $input['save_to_file'] ?? true;

if (!$inscriptionId) {
    echo json_encode(['success' => false, 'message' => 'ID manquant']);
    exit;
}

try {
    $database = new Database();
    $db = $database->getConnection();
    
    // Si pas de data, on récupère en base
    if (!$data) {
        $stmt = $db->prepare("SELECT prenom, nom, pays_residence, nom_pays FROM inscriptions WHERE id = :id");
        $stmt->execute([':id' => $inscriptionId]);
        $data = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$data) {
            echo json_encode(['success' => false, 'message' => 'Inscription non trouvée']);
            exit;
        }
    }

    // Créer le dossier
    $qrDir = __DIR__ . '/uploads/qrcodes/';
    if (!file_exists($qrDir)) {
        mkdir($qrDir, 0777, true);
    }

    // Préparer les données
    $qrData = is_string($data) ? json_decode($data, true) : $data;
    $prenom = $qrData['prenom'] ?? '';
    $nom = $qrData['nom'] ?? '';
    $pays = $qrData['pays_residence'] ?? ($qrData['nom_pays'] ?? ($qrData['pays'] ?? ''));
    
    // Texte du QR code (simple)
    $qrText = "CONAT-AYF 2026\n";
    $qrText .= "ID: $inscriptionId\n";
    $qrText .= "Nom: $prenom $nom\n";
    $qrText .= "Pays: $pays";

    // Générer le QR
    $qrCode = QrCode::create($qrText)
        ->setEncoding(new Encoding('UTF-8'))
        ->setErrorCorrectionLevel(new ErrorCorrectionLevelHigh())
        ->setSize(500)
        ->setMargin(10);

    $writer = new PngWriter();
    $result = $writer->write($qrCode);

    if ($saveToFile) {
        $filename = 'qr_' . $inscriptionId . '_' . time() . '.png';
        $filepath = $qrDir . $filename;
        $result->saveToFile($filepath);
        
        $baseUrl = getBaseUrl();
        $url = '/api/uploads/qrcodes/' . $filename;
        
        // Mettre à jour la base de données
        $stmtUpdate = $db->prepare("UPDATE inscriptions SET qr_code_path = :path WHERE id = :id");
        $stmtUpdate->execute([
            ':path' => $url,
            ':id' => $inscriptionId
        ]);
        
        echo json_encode(['success' => true, 'qr_url' => getBaseUrl() . $url]);
    } else {
        echo json_encode(['success' => true, 'qr_base64' => base64_encode($result->getString())]);
    }
    
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Erreur: ' . $e->getMessage()]);
}
?>