<?php
// api/diag.php - Diagnostic technique pour Hostinger

header('Content-Type: text/plain; charset=UTF-8');

echo "--- DIAGNOSTIC SYSTÈME AYF CONAT ---\n\n";

// 1. Version PHP
echo "Version PHP : " . phpversion() . "\n";

// 2. Extensions critiques
$extensions = ['gd', 'mbstring', 'pdo_mysql', 'openssl'];
foreach ($extensions as $ext) {
    echo "Extension '$ext' : " . (extension_loaded($ext) ? "OUI ✅" : "NON ❌") . "\n";
}

// 3. Détails GD (pour les badges)
if (extension_loaded('gd')) {
    $info = gd_info();
    echo "GD version : " . $info['GD Version'] . "\n";
    echo "Support FreeType (Polices TTF) : " . ($info['FreeType Support'] ? "OUI ✅" : "NON ❌") . "\n";
}

// 4. Limites de mémoire
echo "Limite mémoire : " . ini_get('memory_limit') . "\n";
echo "Temps d'exécution max : " . ini_get('max_execution_time') . "s\n";

// 5. Chemins et fichiers
$fontPath = __DIR__ . '/../fonts/open_sans.ttf';
$vendorPath = __DIR__ . '/../vendor/autoload.php';

echo "Dossier 'fonts' accessible : " . (is_dir(__DIR__ . '/../fonts') ? "OUI ✅" : "NON ❌") . "\n";
echo "Fichier police trouvé : " . (file_exists($fontPath) ? "OUI ✅" : "NON ❌") . "\n";
echo "Dossier 'vendor' (Librairies) : " . (file_exists($vendorPath) ? "OUI ✅" : "NON ❌ (OBLIGATOIRE)") . "\n";

$badgeDir = __DIR__ . '/uploads/badges/';
echo "Dossier 'uploads/badges' inscriptible : " . (is_writable($badgeDir) ? "OUI ✅" : "NON ❌ (CHMOD 775/777 requis)") . "\n";

echo "\n--- FIN DU DIAGNOSTIC ---";
