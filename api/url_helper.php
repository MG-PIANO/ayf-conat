<?php
/**
 * Helper to determine the base URL of the application dynamically.
 * Useful for building absolute URLs for files (QR codes, proofs, etc.)
 */
function getBaseUrl() {
    $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https' : 'http');
    $host = $_SERVER['HTTP_HOST'];
    $scriptName = $_SERVER['SCRIPT_NAME'];
    
    // We want the directory containing the 'api' folder
    // e.g., if we are in /conat_ayf/api/generate_qr.php, we want /conat_ayf
    // if we are in /api/generate_qr.php (root), we want empty string
    
    $apiPos = strpos($scriptName, '/api/');
    if ($apiPos !== false) {
        $baseDir = substr($scriptName, 0, $apiPos);
        return $protocol . '://' . $host . $baseDir;
    }
    
    return $protocol . '://' . $host;
}
?>
