<?php
// build base URL dynamically so code works locally and in production
// Build base URL dynamically to handle root or subfolder deployment
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$script_name = $_SERVER['SCRIPT_NAME']; // e.g. /conat_ayf/api/config/paths.php
$base_dir = str_replace('/api/config/paths.php', '', $script_name);
define('BASE_URL', $protocol . '://' . $host . $base_dir);
define('API_URL', BASE_URL . '/api');
define('UPLOAD_PATH', __DIR__ . '/../uploads/');
define('PROOFS_PATH', UPLOAD_PATH . 'proofs/');
define('QRCODES_PATH', UPLOAD_PATH . 'qrcodes/');

// Créer les dossiers s'ils n'existent pas
if (!file_exists(UPLOAD_PATH)) {
    mkdir(UPLOAD_PATH, 0777, true);
}
if (!file_exists(PROOFS_PATH)) {
    mkdir(PROOFS_PATH, 0777, true);
}
if (!file_exists(QRCODES_PATH)) {
    mkdir(QRCODES_PATH, 0777, true);
}
?>