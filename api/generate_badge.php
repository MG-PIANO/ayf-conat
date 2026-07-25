<?php
// Désactiver l'affichage des erreurs directes
ini_set('display_errors', 0);
ini_set('log_errors', 1);
error_reporting(E_ALL);
ini_set('memory_limit', '512M');

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/../vendor/autoload.php';

use Endroid\QrCode\QrCode;
use Endroid\QrCode\Writer\PngWriter;
use Endroid\QrCode\Encoding\Encoding;
use Endroid\QrCode\ErrorCorrectionLevel\ErrorCorrectionLevelHigh;

/**
 * Fonction utilitaire pour dessiner le texte avec retour à la ligne
 */
if (!function_exists('drawWrappedText')) {
    function drawWrappedText($im, $size, $startY, $color, $font, $text, $width, $useTTF, $maxLineChars = 15, $isBold = true) {
        $lines = explode("\n", wordwrap($text, $maxLineChars, "\n"));
        $y = (int)$startY;
        $lineHeight = (int)($size * 1.3);

        foreach ($lines as $line) {
            if ($useTTF && !empty($font)) {
                $bbox = imagettfbbox($size, 0, $font, $line);
                $x = (int)(($width - ($bbox[2] - $bbox[0])) / 2);
                imagettftext($im, $size, 0, $x, $y, $color, $font, $line);
                if ($isBold) {
                    imagettftext($im, $size, 0, $x + 1, $y, $color, $font, $line); // Effet gras
                }
            } else {
                $x = (int)(($width - (strlen($line) * 9)) / 2);
                imagestring($im, 5, $x, $y - 10, $line, $color);
            }
            $y += $lineHeight;
        }
        return $y; 
    }
}

/**
 * Génère le badge
 */
function generateBadge($inscription_id) {
    global $db;
    
    try {
        if (!$db) {
            $database = new Database();
            $db = $database->getConnection();
        }

        $stmt = $db->prepare("SELECT * FROM inscriptions WHERE id = :id");
        $stmt->execute([':id' => $inscription_id]);
        $data = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$data) return ['success' => false, 'message' => 'Inscription non trouvée'];

        $lang = $data['langue'] ?? 'fr';
        $pass_type = $data['pass_type'] ?? 'officiel';

        $img_dir = __DIR__ . '/../components/image/';
        if ($lang === 'en') {
            $pattern = ($pass_type === 'officiel') ? "*Officiel*Anglais*" : "*gratuit*Anglais*";
        } else {
            $pattern = ($pass_type === 'officiel') ? "*Officiel*" : "*pass*gratuit*";
        }

        $files = glob($img_dir . $pattern . ".png");
        $bg_path = "";
        if ($lang === 'fr') {
            foreach ($files as $f) { if (stripos($f, 'Anglais') === false) { $bg_path = $f; break; } }
        } else {
            $bg_path = !empty($files) ? $files[0] : "";
        }

        if (empty($bg_path) || !file_exists($bg_path)) return ['success' => false, 'message' => "Modèle introuvable."];

        $badge = @imagecreatefrompng($bg_path);
        if (!$badge) return ['success' => false, 'message' => "Erreur de chargement de l'image."];

        $width = imagesx($badge);
        $height = imagesy($badge);
        $text_color = imagecolorallocate($badge, 20, 20, 20); 
        $fontPath = __DIR__ . '/../vendor/endroid/qrcode/assets/open_sans.ttf';
        $useTTF = file_exists($fontPath);

        // --- 4. Écriture du PRÉNOM et NOM ---
        $prenom = mb_strtoupper($data['prenom'] ?? '', 'UTF-8');
        $nom = mb_strtoupper($data['nom'] ?? '', 'UTF-8');
        
        $prenomLen = mb_strlen($prenom, 'UTF-8');
        $nomLen = mb_strlen($nom, 'UTF-8');

        // Taille dynamique pour le prénom (plus grand par défaut)
        if ($prenomLen <= 10) $pSize = 38;
        elseif ($prenomLen <= 15) $pSize = 32;
        elseif ($prenomLen <= 22) $pSize = 28;
        else $pSize = 24;

        // Taille dynamique pour le nom (plus grand par défaut)
        if ($nomLen <= 10) $nSize = 52;
        elseif ($nomLen <= 15) $nSize = 44;
        elseif ($nomLen <= 22) $nSize = 36;
        else $nSize = 30;

        // Position de départ à 440 (un peu plus haut pour équilibrer)
        // Augmentation de maxLineChars pour éviter les retours à la ligne trop tôt
        $nextY = drawWrappedText($badge, $pSize, 440, $text_color, $fontPath, $prenom, $width, $useTTF, 22, false);
        $nextY = drawWrappedText($badge, $nSize, $nextY + 10, $text_color, $fontPath, $nom, $width, $useTTF, 18, true);

        // --- 5. Ajout du Pays ---
        $pays = $data['pays_residence'] ?? $data['nom_pays'] ?? $data['nation_fgbmfi'] ?? $data['nationalite'] ?? '';
        $pays = mb_strtoupper(trim($pays), 'UTF-8');
        
        if (!empty($pays)) {
            $paySize = (mb_strlen($pays, 'UTF-8') > 20) ? 22 : 26;
            $nextY = drawWrappedText($badge, $paySize, $nextY + 20, $text_color, $fontPath, $pays, $width, $useTTF, 35, false);
        }

        // --- 6. QR Code (Positionné plus bas et taille optimisée) ---
        $baseUrl = (isset($_SERVER['HTTPS']) ? "https" : "http") . "://$_SERVER[HTTP_HOST]";
        $qrData = $baseUrl . "/verify/" . $inscription_id;
        $qrCode = QrCode::create($qrData)
            ->setEncoding(new Encoding('UTF-8'))
            ->setErrorCorrectionLevel(new ErrorCorrectionLevelHigh())
            ->setSize(300)
            ->setMargin(0);
        $writer = new PngWriter();
        $qrResult = $writer->write($qrCode);
        $qrImage = imagecreatefromstring($qrResult->getString());

        $qrSize = 230; // Taille un peu réduite pour aérer
        $qrX = (int)(($width - $qrSize) / 2);
        $qrY = (int)($height - 380); // Descendu (auparavant 430)
        imagecopyresampled($badge, $qrImage, $qrX, $qrY, 0, 0, $qrSize, $qrSize, imagesx($qrImage), imagesy($qrImage));
        imagedestroy($qrImage);

        // --- 7. Rôle ---
        $role = ($pass_type === 'officiel') ? ($lang === 'en' ? "OFFICIAL" : "OFFICIEL") : ($lang === 'en' ? "PARTICIPANT" : "PARTICIPANT");
        drawWrappedText($badge, 28, $height - 85, $text_color, $fontPath, $role, $width, $useTTF, 20, true);

        // --- 8. Sauvegarde ---
        $badgeDir = __DIR__ . '/uploads/badges/';
        if (!file_exists($badgeDir)) @mkdir($badgeDir, 0777, true);
        $filename = 'badge_' . $inscription_id . '_' . time() . '.png';
        $filepath = $badgeDir . $filename;
        imagepng($badge, $filepath);
        imagedestroy($badge);

        $updateStmt = $db->prepare("UPDATE inscriptions SET badge_path = :badge_path WHERE id = :id");
        $updateStmt->execute([':badge_path' => '/api/uploads/badges/' . $filename, ':id' => $inscription_id]);

        return ['success' => true, 'badge_url' => $baseUrl . '/api/uploads/badges/' . $filename];

    } catch (Exception $e) {
        return ['success' => false, 'message' => "Erreur: " . $e->getMessage()];
    }
}

// Support API direct
if (basename(__FILE__) == basename($_SERVER['SCRIPT_FILENAME'])) {
    header('Content-Type: application/json; charset=UTF-8');
    $input = json_decode(file_get_contents('php://input'), true);
    $id = $input['inscription_id'] ?? ($_GET['id'] ?? null);
    if ($id) {
        $database = new Database(); $db = $database->getConnection();
        echo json_encode(generateBadge($id));
    }
}
?>
