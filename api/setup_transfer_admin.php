<?php
// FICHIER TEMPORAIRE - SUPPRIMER APRÈS UTILISATION !
require_once __DIR__ . '/config/database.php';

try {
    $database = new Database();
    $db = $database->getConnection();
    
    $email = 'admin@wortispay.com';
    $password = 'WortisPay!Admin@2026$';
    $hashed = password_hash($password, PASSWORD_BCRYPT);
    
    // Vérifier si le compte existe déjà
    $check = $db->prepare("SELECT id FROM administrateurs WHERE email = ?");
    $check->execute([$email]);
    
    if ($check->rowCount() > 0) {
        $stmt = $db->prepare("UPDATE administrateurs SET mot_de_passe = ?, actif = 1 WHERE email = ?");
        $stmt->execute([$hashed, $email]);
        echo "<h2 style='color:green'>✅ Mot de passe mis à jour pour : $email</h2>";
    } else {
        $stmt = $db->prepare("INSERT INTO administrateurs (nom_complet, email, mot_de_passe, role, actif) VALUES (?, ?, ?, 'super_admin', 1)");
        $stmt->execute(['Super Admin Transferts', $email, $hashed]);
        echo "<h2 style='color:green'>✅ Compte créé : $email</h2>";
    }
    
    echo "<p><b>Email :</b> $email</p>";
    echo "<p><b>Mot de passe :</b> WortisPay!Admin@2026\$</p>";
    echo "<hr><p style='color:red'><b>⚠️ SUPPRIMEZ CE FICHIER MAINTENANT !</b></p>";
    
} catch (Exception $e) {
    echo "<h2 style='color:red'>❌ Erreur : " . $e->getMessage() . "</h2>";
}
?>
