<?php
// api/power_fix.php - Réparation de force pour les polices de caractères

header('Content-Type: text/html; charset=UTF-8');

echo "<html><body style='font-family:sans-serif; padding:40px; background:#f0f4f8;'>";
echo "<div style='max-width:800px; margin:auto; background:white; padding:30px; border-radius:15px; box-shadow:0 10px 25px rgba(0,0,0,0.1);'>";
echo "<h1 style='color:#004430;'>🛠️ Réparateur de Polices de Badge</h1>";

$fontName = 'open_sans.ttf';
$targetDir = __DIR__ . '/../fonts/';
$targetFile = $targetDir . $fontName;

// 1. Créer le dossier s'il n'existe pas
if (!is_dir($targetDir)) {
    echo "<p>📁 Création du dossier <code>$targetDir</code>... ";
    if (mkdir($targetDir, 0777, true)) {
        echo "<span style='color:green;'>OK</span></p>";
    } else {
        echo "<span style='color:red;'>ERREUR</span></p>";
    }
} else {
    echo "<p>📁 Le dossier <code>fonts/</code> existe déjà. <span style='color:blue;'>PASSÉ</span></p>";
}

// 2. Chercher la police partout sur le serveur (Max 3 niveaux)
echo "<h3>🔍 Recherche de '$fontName' sur votre hébergement...</h3>";
$foundPath = '';

function findFont($dir, $filename, &$foundPath, $depth = 0) {
    if ($depth > 4) return;
    $items = @scandir($dir);
    if (!$items) return;
    
    foreach ($items as $item) {
        if ($item == '.' || $item == '..') continue;
        $path = $dir . '/' . $item;
        
        if (is_dir($path)) {
            findFont($path, $filename, $foundPath, $depth + 1);
        } elseif (strtolower($item) == strtolower($filename)) {
            $foundPath = $path;
            return;
        }
        if ($foundPath) return; // Trouvé !
    }
}

// Lancer la recherche à partir de la racine du site
$root = realpath(__DIR__ . '/../');
findFont($root, $fontName, $foundPath);

if ($foundPath) {
    echo "<p style='padding:10px; background:#e8f5e9; border-left:5px solid green;'>✅ Police trouvée à : <code>$foundPath</code></p>";
    
    // 3. Copier la police vers la destination
    if ($foundPath !== $targetFile) {
        echo "<p>🚀 Copie vers la destination <code>$targetFile</code>... ";
        if (copy($foundPath, $targetFile)) {
            echo "<span style='color:green;'>RÉUSSI 🎉</span></p>";
            chmod($targetFile, 0644);
        } else {
            echo "<span style='color:red;'>ÉCHEC. Essayez de le faire manuellement.</span></p>";
        }
    } else {
        echo "<p>✨ La police est déjà au bon endroit !</p>";
    }
} else {
    echo "<p style='padding:10px; background:#ffebee; border-left:5px solid red;'>⚠️ Police non trouvée sur le serveur. Avez-vous envoyé le dossier <b>vendor</b> ?</p>";
    echo "<p><i>Conseil technique : Vous pouvez copier manuellement <code>vendor/endroid/qr-code/assets/open_sans.ttf</code> dans <code>fonts/open_sans.ttf</code></i></p>";
}

// 4. Vérifier les permissions du dossier d'upload
$uploadDir = __DIR__ . '/uploads/badges/';
if (!is_dir($uploadDir)) @mkdir($uploadDir, 0777, true);
@chmod($uploadDir, 0777);
echo "<p>🛡️ Permissions dossier d'upload : <span style='color:green;'>OK</span></p>";

echo "<hr style='margin:40px 0; border:0; border-top:1px solid #ddd;'>";
echo "<a href='../' style='display:inline-block; padding:15px 25px; background:#004430; color:white; text-decoration:none; border-radius:10px; font-weight:bold;'>RETOUR AU SITE</a>";
echo "</div></body></html>";
