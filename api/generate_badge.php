<?php
// api/generate_badge.php
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/url_helper.php';

// Optimization for high-res logo processing
ini_set('memory_limit', '512M');
// Disable error display to avoid breaking JSON response
ini_set('display_errors', 0);
error_reporting(E_ALL);

if (!file_exists(__DIR__ . '/../vendor/autoload.php')) {
    die(json_encode(['success' => false, 'message' => 'Vendor missing']));
}
require_once __DIR__ . '/../vendor/autoload.php';

use Endroid\QrCode\QrCode;
use Endroid\QrCode\Writer\PngWriter;
use Endroid\QrCode\Encoding\Encoding;
use Endroid\QrCode\ErrorCorrectionLevel\ErrorCorrectionLevelHigh;

function generateBadge($inscription_id, $db = null) {
    // Si $db n'est pas fourni, on l'initialise
    if ($db === null) {
        $database = new Database();
        $db = $database->getConnection();
    }
    
    // 1. Fetch Inscription Data
    $stmt = $db->prepare("SELECT * FROM inscriptions WHERE id = :id");
    $stmt->execute([':id' => $inscription_id]);
    $data = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$data) return ['success' => false, 'message' => 'Inscription non trouvée'];
    
    // 2. Prepare QR Code
    $baseUrl = getBaseUrl();
    $qrText = $baseUrl . "/badge_info.php?id=" . $inscription_id . "&event=AYF-CONAT";
    
    $qrCode = QrCode::create($qrText)
        ->setEncoding(new Encoding('UTF-8'))
        ->setErrorCorrectionLevel(new ErrorCorrectionLevelHigh())
        ->setSize(250)
        ->setMargin(5);

    $writer = new PngWriter();
    $qrResult = $writer->write($qrCode);
    $qrImage = imagecreatefromstring($qrResult->getString());
    
    // 3. Create Badge Background (GD) - Higher Resolution
    $width = 800;
    $height = 1100;
    $badge = imagecreatetruecolor($width, $height);
    
    // Colors
    $white = imagecolorallocate($badge, 255, 255, 255);
    $off_white = imagecolorallocate($badge, 242, 242, 240); // F2F2F0
    $dark_green = imagecolorallocate($badge, 0, 68, 48);   // #004430
    $text_black = imagecolorallocate($badge, 20, 20, 20);
    $text_grey = imagecolorallocate($badge, 60, 60, 60);
    
    imagefill($badge, 0, 0, $off_white);
    
    // 4. Header Logos
    $logo_y = 60;
    $logo_h = 130;
    
    $logos_dir = __DIR__ . '/../components/image/';
    $logos = [
        ['file' => 'AYF Logo.png', 'x' => 50],
        ['file' => 'Logo.png', 'x' => 325],
        ['file' => 'CONAT Logo.jpeg', 'x' => 600]
    ];
    
    foreach ($logos as $l) {
        $path = $logos_dir . $l['file'];
        if (file_exists($path)) {
            $logo_data = file_get_contents($path);
            $src = imagecreatefromstring($logo_data);
            if ($src) {
                // Resize while maintaining aspect ratio
                $sw = imagesx($src);
                $sh = imagesy($src);
                $ratio = $sw / $sh;
                $tw = (int)($logo_h * $ratio);
                imagecopyresampled($badge, $src, $l['x'], $logo_y, 0, 0, $tw, $logo_h, $sw, $sh);
                imagedestroy($src);
            } else {
                error_log("Générer Badge: Échec de chargement du logo $path");
            }
        } else {
            error_log("Générer Badge: Logo introuvable à $path");
        }
    }
    
    // 5. Dark Green Banner
    imagefilledrectangle($badge, 0, 260, $width, 420, $dark_green);
    
    // Font setup - Robust search for the font file
    $fontPath = '';
    $potentialPaths = [
        __DIR__ . '/../fonts/open_sans.ttf',           // Root /fonts (Expected)
        __DIR__ . '/fonts/open_sans.ttf',              // api/fonts
        __DIR__ . '/../vendor/endroid/qr-code/assets/open_sans.ttf' // Vendor fallback
    ];

    foreach ($potentialPaths as $path) {
        if (file_exists($path)) {
            $fontPath = $path;
            break;
        }
        // Case-insensitive check
        $pathInfo = pathinfo($path);
        $altPath = $pathInfo['dirname'] . '/Open_Sans.ttf';
        if (file_exists($altPath)) {
            $fontPath = $altPath;
            break;
        }
    }

    // Recursive search fallback
    if ($fontPath === '') {
        $rootSearch = realpath(__DIR__ . '/../');
        $it = new RecursiveDirectoryIterator($rootSearch, RecursiveDirectoryIterator::SKIP_DOTS);
        $ri = new RecursiveIteratorIterator($it, RecursiveIteratorIterator::SELF_FIRST);
        foreach ($ri as $file) {
            if (strtolower($file->getFilename()) === 'open_sans.ttf') {
                $fontPath = $file->getPathname();
                break;
            }
        }
    }

    $fontsExist = ($fontPath !== '') && function_exists('imagettftext');

    // Helper for Simulated Bold
    if (!function_exists('drawBoldText')) {
        function drawBoldText($image, $size, $angle, $x, $y, $color, $font, $text) {
            imagettftext($image, $size, $angle, $x, $y, $color, $font, $text);
            imagettftext($image, $size, $angle, $x + 1, $y, $color, $font, $text);
            imagettftext($image, $size, $angle, $x, $y + 1, $color, $font, $text);
        }
    }

    /**
     * Helper to draw centered and wrapped text
     * Returns the new Y position after the block
     */
    if (!function_exists('drawCenteredWrappedText')) {
        function drawCenteredWrappedText($image, $size, $font, $text, $startY, $color, $maxWidth, $lineSpacing = 1.3, $isBold = false) {
            if (empty($text)) return $startY;
            
            $words = explode(' ', $text);
            $lines = [];
            $currentLine = '';
            
            foreach ($words as $word) {
                $testLine = $currentLine === '' ? $word : $currentLine . ' ' . $word;
                $bbox = imagettfbbox($size, 0, $font, $testLine);
                $lineWidth = $bbox[2] - $bbox[0];
                
                if ($lineWidth > $maxWidth && $currentLine !== '') {
                    $lines[] = $currentLine;
                    $currentLine = $word;
                } else {
                    $currentLine = $testLine;
                }
            }
            $lines[] = $currentLine;
            
            $y = $startY;
            foreach ($lines as $line) {
                if (trim($line) === '') continue;
                
                // Final safety: reduce font size if this specific line is still too wide
                $fontSize = $size;
                $bbox = imagettfbbox($fontSize, 0, $font, $line);
                $w = $bbox[2] - $bbox[0];
                
                while ($w > $maxWidth && $fontSize > 12) {
                    $fontSize -= 2;
                    $bbox = imagettfbbox($fontSize, 0, $font, $line);
                    $w = $bbox[2] - $bbox[0];
                }
                
                $x = (800 - $w) / 2;
                if ($isBold) {
                    drawBoldText($image, $fontSize, 0, $x, $y, $color, $font, $line);
                } else {
                    imagettftext($image, $fontSize, 0, $x, $y, $color, $font, $line);
                }
                $y += ($fontSize * $lineSpacing) + 10;
            }
            return $y;
        }
    }

    // Banner Text (Dates & Location)
    if ($fontsExist) {
        try {
            $lang = $data['langue'] ?? 'fr';
            
            // "28 - 31 Octobre 2026"
            $textDate = ($lang === 'en') ? "October 28 - 31, 2026" : "28 - 31 Octobre 2026";
            
            $bbox = imagettfbbox(32, 0, $fontPath, $textDate);
            $x = ($width - ($bbox[2] - $bbox[0])) / 2;
            drawBoldText($badge, 32, 0, $x, 325, $white, $fontPath, $textDate);
            
            // "Brazzaville"
            $bbox = imagettfbbox(35, 0, $fontPath, "Brazzaville");
            $x = ($width - ($bbox[2] - $bbox[0])) / 2;
            imagettftext($badge, 35, 0, $x, 390, $white, $fontPath, "Brazzaville");
        } catch (Exception $e) {
            error_log("Générer Badge: Erreur TTF Banner: " . $e->getMessage());
        }
    }
    
    // 6. Name Section
    if ($fontsExist) {
        try {
            // Initial Y position for content (Moved up from 560 to 470 for more space)
            $currentY = 470;
            $maxWidth = 650; // High safety margin

            // Prénom (Centered, Capitalized, Wrapped, Scaled)
            $prenomText = $data['prenom'];
            if (function_exists('mb_convert_case')) {
                $prenomText = mb_convert_case($data['prenom'], MB_CASE_TITLE, "UTF-8");
            }
            $currentY = drawCenteredWrappedText($badge, 40, $fontPath, $prenomText, $currentY, $text_black, $maxWidth, 1.1);
            
            // Minimal gap
            $currentY += 10;
            
            // NOM (Centered, Bold, ALL CAPS, Wrapped, Scaled)
            $nomText = safeUppercase($data['nom']);
            $currentY = drawCenteredWrappedText($badge, 55, $fontPath, $nomText, $currentY, $text_black, $maxWidth, 1.1, true);
            
            // Minimal gap before Country
            $currentY += 10;
            
            // Pays (Green, Centered, Wrapped, Scaled)
            $paysText = $data['pays_residence'] ?: $data['nom_pays'];
            drawCenteredWrappedText($badge, 30, $fontPath, $paysText, $currentY, $dark_green, $maxWidth, 1.1);

        } catch (Exception $e) {
            error_log("Générer Badge: Erreur TTF Name Section: " . $e->getMessage());
        }
    }
 else {
        // Fallback sans TTF (Safe Mode Enhanced)
        $lang = $data['langue'] ?? 'fr';
        $fullName = mb_strtoupper($data['prenom'] . " " . $data['nom'], 'UTF-8');
        $countryName = $data['pays_residence'] ?: $data['nom_pays'];
        
        // Translate Date for Fallback
        $textDate = ($lang === 'en') ? "October 28 - 31, 2026" : "28 - 31 Octobre 2026";
        $loc = "Brazzaville";

        // Simulating "Large" text without TTF
        $center = $width / 2;
        imagestring($badge, 5, $center - (strlen($textDate) * 4.5), 300, $textDate, $white);
        imagestring($badge, 5, $center - (strlen($loc) * 4.5), 340, $loc, $white);
        
        imagestring($badge, 5, $center - (strlen($fullName) * 4.5), 550, $fullName, $text_black);
        imagestring($badge, 5, $center - (strlen($countryName) * 4.5), 620, $countryName, $dark_green);
        
        // Indicate Safe Mode on the very bottom
        $modeText = ($lang === 'en') ? "Safe Mode (Missing fonts)" : "Mode Secours (Fonds manquants)";
        imagestring($badge, 2, 10, $height - 20, $modeText, $text_grey);
    }
    
    // 7. Merge QR Code (Bottom Centered)
    $qrs = 250;
    $qr_x = ($width - $qrs) / 2;
    $qr_y = 850;
    imagecopyresampled($badge, $qrImage, $qr_x, $qr_y, 0, 0, $qrs, $qrs, imagesx($qrImage), imagesy($qrImage));
    
    // 8. Save Files
    $badgeDir = __DIR__ . '/uploads/badges/';
    if (!file_exists($badgeDir)) mkdir($badgeDir, 0777, true);
    
    $filename = 'badge_' . $inscription_id . '_' . time() . '.png';
    $filepath = $badgeDir . $filename;
    imagepng($badge, $filepath);
    
    $qrDir = __DIR__ . '/uploads/qrcodes/';
    if (!file_exists($qrDir)) mkdir($qrDir, 0777, true);
    $qrFilename = 'qr_' . $inscription_id . '_' . time() . '.png';
    $qrFilepath = $qrDir . $qrFilename;
    imagepng($qrImage, $qrFilepath);

    // 9. Update Database
    unset($src); // Clean up
    imagedestroy($badge);
    imagedestroy($qrImage);
    
    try {
        $updateStmt = $db->prepare("UPDATE inscriptions SET badge_path = :badge_path, qr_code_path = :qr_path WHERE id = :id");
        $updateStmt->execute([
            ':badge_path' => '/api/uploads/badges/' . $filename,
            ':qr_path' => '/api/uploads/qrcodes/' . $qrFilename,
            ':id' => $inscription_id
        ]);
    } catch (Exception $e) {
        error_log("Générer Badge DB Update Error: " . $e->getMessage());
    }
    
    return [
        'success' => true, 
        'badge_url' => $baseUrl . '/api/uploads/badges/' . $filename,
        'badge_path' => $filepath
    ];
}

/**
 * Helper to uppercase UTF-8 string safely
 */
function safeUppercase($str) {
    if (function_exists('mb_strtoupper')) {
        return mb_strtoupper($str, 'UTF-8');
    }
    return strtoupper($str);
}

// If called directly via API
if (basename(__FILE__) == basename($_SERVER['SCRIPT_FILENAME'])) {
    header('Content-Type: application/json');
    $input = json_decode(file_get_contents('php://input'), true);
    $id = $input['inscription_id'] ?? ($_GET['id'] ?? null);
    
    if (!$id) {
        echo json_encode(['success' => false, 'message' => 'ID manquant']);
        exit;
    }
    
    $database = new Database();
    $db = $database->getConnection();
    $res = generateBadge($id);
    echo json_encode($res);
}
?>
