<?php
// DIAGNOSTIC - SUPPRIMER APRÈS UTILISATION
header("Content-Type: text/html; charset=UTF-8");

echo "<h2>🔍 Diagnostic Dashboard Transferts</h2>";
echo "<hr>";

// Test 1 : Connexion à la base
echo "<h3>1. Connexion Base de Données</h3>";
try {
    require_once __DIR__ . '/config/database.php';
    $database = new Database();
    $db = $database->getConnection();
    echo "<p style='color:green'>✅ Connexion réussie</p>";
} catch (Exception $e) {
    echo "<p style='color:red'>❌ Erreur : " . $e->getMessage() . "</p>";
    exit;
}

// Test 2 : Table inscriptions
echo "<h3>2. Table 'inscriptions'</h3>";
try {
    $stmt = $db->query("SELECT COUNT(*) as total FROM inscriptions");
    $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    echo "<p style='color:green'>✅ Table trouvée — <b>$total inscriptions</b> au total</p>";
} catch (Exception $e) {
    echo "<p style='color:red'>❌ Table introuvable : " . $e->getMessage() . "</p>";
    exit;
}

// Test 3 : Colonnes présentes
echo "<h3>3. Colonnes disponibles</h3>";
try {
    $stmt = $db->query("SELECT * FROM inscriptions LIMIT 1");
    if ($stmt->rowCount() > 0) {
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        echo "<p>Colonnes : <b>" . implode(', ', array_keys($row)) . "</b></p>";
        echo "<p>Exemple d'inscription :</p><pre style='background:#eee;padding:10px'>";
        // Masquer les données sensibles
        $safe = $row;
        unset($safe['email'], $safe['telephone']);
        print_r($safe);
        echo "</pre>";
    } else {
        echo "<p style='color:orange'>⚠️ Table vide - aucune inscription</p>";
    }
} catch (Exception $e) {
    echo "<p style='color:red'>❌ Erreur colonnes : " . $e->getMessage() . "</p>";
}

// Test 4 : Statuts de paiement existants
echo "<h3>4. Statuts de paiement dans la base</h3>";
try {
    $stmt = $db->query("SELECT statut_paiement, COUNT(*) as nb FROM inscriptions GROUP BY statut_paiement");
    $statuts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    if (count($statuts) > 0) {
        foreach ($statuts as $s) {
            echo "<p>• <b>{$s['statut_paiement']}</b> : {$s['nb']} inscription(s)</p>";
        }
    } else {
        echo "<p style='color:orange'>Aucun statut trouvé</p>";
    }
} catch (Exception $e) {
    echo "<p style='color:red'>❌ Erreur statuts : " . $e->getMessage() . "</p>";
}

// Test 5 : Appel direct à l'API transfers.php
echo "<h3>5. Réponse brute de l'API transfers.php</h3>";
$apiUrl = (isset($_SERVER['HTTPS']) ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'] . '/api/admin/transfers.php';
echo "<p>URL testée : <code>$apiUrl</code></p>";
$result = @file_get_contents($apiUrl);
if ($result) {
    $json = json_decode($result, true);
    echo "<p style='color:green'>✅ API répond</p>";
    echo "<pre style='background:#eee;padding:10px'>" . print_r($json, true) . "</pre>";
} else {
    echo "<p style='color:red'>❌ L'API ne répond pas ou le fichier n'existe pas sur ce chemin.</p>";
    echo "<p>→ Vérifiez que <code>api/admin/transfers.php</code> est bien uploadé sur Hostinger.</p>";
}

echo "<hr><p style='color:red'><b>⚠️ SUPPRIMEZ CE FICHIER APRÈS DIAGNOSTIC !</b></p>";
?>
