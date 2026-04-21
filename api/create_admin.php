<?php
// Fichier : conat_ayf/api/create_admin.php
// ATTENTION : Supprimez ce fichier de Hostinger après avoir créé votre compte pour des raisons de sécurité !

require_once __DIR__ . '/config/database.php';

$message = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $nom = trim($_POST['nom'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $password = trim($_POST['password'] ?? '');
    $role = $_POST['role'] ?? 'admin';

    if (!empty($nom) && !empty($email) && !empty($password)) {
        try {
            $database = new Database();
            $db = $database->getConnection();
            
            // Vérifier si l'email existe déjà
            $check = $db->prepare('SELECT id FROM administrateurs WHERE email = ?');
            $check->execute([$email]);
            if ($check->rowCount() > 0) {
                $message = '<div class="alert alert-error">Erreur : Un administrateur avec cet email existe déjà.</div>';
            } else {
                // Insérer le nouvel admin
                $insert = $db->prepare('INSERT INTO administrateurs (nom_complet, email, mot_de_passe, role, actif) VALUES (?, ?, ?, ?, 1)');
                // Hachage du mot de passe
                $hashed_password = password_hash($password, PASSWORD_BCRYPT);
                
                if ($insert->execute([$nom, $email, $hashed_password, $role])) {
                    $message = '<div class="alert alert-success">✅ Nouvel administrateur ajouté avec succès ! Vous pouvez maintenant vous connecter avec cet email.</div>';
                } else {
                    $message = '<div class="alert alert-error">Erreur lors de l\'ajout dans la base de données.</div>';
                }
            }
        } catch (Exception $e) {
            $message = '<div class="alert alert-error">Erreur technique : ' . $e->getMessage() . '</div>';
        }
    } else {
        $message = '<div class="alert alert-error">Veuillez remplir tous les champs !</div>';
    }
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ajouter un Administrateur - AYF CONAT</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px 20px; background: #f4f7f6; color: #333; }
        .container { max-width: 500px; margin: auto; background: white; padding: 30px; border-radius: 12px; box-shadow: 0 8px 20px rgba(0,0,0,0.08); }
        h2 { margin-top: 0; color: #004430; text-align: center; }
        p.warning { background: #fff3cd; color: #856404; padding: 10px; border-left: 4px solid #ffeeba; border-radius: 4px; font-size: 14px; margin-bottom: 25px; line-height: 1.5; }
        label { font-weight: 600; font-size: 14px; margin-bottom: 8px; display: block; color: #555; }
        input, select { width: 100%; padding: 12px; margin-bottom: 20px; border: 1px solid #ddd; border-radius: 6px; box-sizing: border-box; font-size: 15px; }
        input:focus, select:focus { border-color: #004430; outline: none; box-shadow: 0 0 0 2px rgba(0,68,48,0.1); }
        button { width: 100%; padding: 14px; background: #004430; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 16px; font-weight: bold; transition: background 0.3s; }
        button:hover { background: #002d20; }
        .alert { padding: 15px; margin-bottom: 20px; border-radius: 6px; font-weight: 500; }
        .alert-success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .alert-error { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
    </style>
</head>
<body>

<div class="container">
    <h2>👤 Ajouter un Administrateur</h2>
    <p class="warning">
        <i>⚠️ <b>Conseil de sécurité</b> : Veuillez absolument supprimer ce fichier de Hostinger (`api/create_admin.php`) juste après avoir créé le compte.</i>
    </p>

    <?php echo $message; ?>

    <form method="POST">
        <label for="nom">Nom complet :</label>
        <input type="text" id="nom" name="nom" required placeholder="Ex: Jean Dupont">

        <label for="email">Email de connexion :</label>
        <input type="email" id="email" name="email" required placeholder="admin@exemple.com">

        <label for="password">Mot de passe :</label>
        <input type="text" id="password" name="password" required placeholder="Nouveau mot de passe">

        <label for="role">Rôle assigné :</label>
        <select id="role" name="role">
            <option value="admin">Administrateur Inscriptions (Par défaut)</option>
            <option value="super_admin">Super Administrateur (Accès total)</option>
            <option value="logistique">Responsable Logistique (Hôtels)</option>
        </select>

        <button type="submit">Créer le compte Administrateur</button>
    </form>
</div>

</body>
</html>
