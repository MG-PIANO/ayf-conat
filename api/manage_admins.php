<?php
// Fichier : conat_ayf/api/manage_admins.php
// ATTENTION : Supprimez ce fichier de Hostinger après avoir géré vos comptes pour des raisons de sécurité !

require_once __DIR__ . '/config/database.php';

$message = '';

try {
    $database = new Database();
    $db = $database->getConnection();

    // Gestion des actions (modifier ou supprimer)
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $action = $_POST['action'] ?? '';

        if ($action === 'edit') {
            $id = $_POST['id'];
            $nom = trim($_POST['nom']);
            $email = trim($_POST['email']);
            $role = $_POST['role'];
            $password = trim($_POST['password']);

            if (!empty($password)) {
                // Mise à jour AVEC nouveau mot de passe
                $stmt = $db->prepare('UPDATE administrateurs SET nom_complet = ?, email = ?, role = ?, mot_de_passe = ? WHERE id = ?');
                $hashed_password = password_hash($password, PASSWORD_BCRYPT);
                if($stmt->execute([$nom, $email, $role, $hashed_password, $id])) {
                    $message = "<div class='alert alert-success'>✅ Profil de <b>$nom</b> modifié avec succès (y compris le mot de passe).</div>";
                }
            } else {
                // Mise à jour SANS changer le mot de passe
                $stmt = $db->prepare('UPDATE administrateurs SET nom_complet = ?, email = ?, role = ? WHERE id = ?');
                if($stmt->execute([$nom, $email, $role, $id])) {
                    $message = "<div class='alert alert-success'>✅ Profil de <b>$nom</b> modifié avec succès.</div>";
                }
            }
        } elseif ($action === 'delete') {
            $id = $_POST['id'];
            // Pour afficher le nom lors de la suppression
            $check = $db->prepare("SELECT nom_complet FROM administrateurs WHERE id = ?");
            $check->execute([$id]);
            $admin_nom = ($check->rowCount() > 0) ? $check->fetchColumn() : 'Inconnu';

            $stmt = $db->prepare('DELETE FROM administrateurs WHERE id = ?');
            if($stmt->execute([$id])) {
                $message = "<div class='alert alert-success'>✅ L'administrateur <b>$admin_nom</b> a été supprimé.</div>";
            }
        }
    }

    // Récupération de tous les administrateurs
    $admins = $db->query("SELECT id, nom_complet, email, role, actif, derniere_connexion FROM administrateurs ORDER BY id ASC")->fetchAll(PDO::FETCH_ASSOC);

} catch (Exception $e) {
    $message = "<div class='alert alert-error'>Erreur technique : " . $e->getMessage() . "</div>";
    $admins = [];
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gestion des Administrateurs - AYF CONAT</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px 20px; background: #f4f7f6; color: #333; margin: 0; }
        .container { max-width: 1100px; margin: auto; background: white; padding: 30px; border-radius: 12px; box-shadow: 0 8px 20px rgba(0,0,0,0.08); overflow-x: auto; }
        h2 { margin-top: 0; color: #004430; text-align: center; font-size: 28px; }
        p.warning { background: #fff3cd; color: #856404; padding: 15px; border-left: 4px solid #ffeeba; border-radius: 4px; font-size: 14.5px; margin-bottom: 25px; line-height: 1.6; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }
        th, td { border: 1px solid #e0e0e0; padding: 12px; text-align: left; vertical-align: middle; }
        th { background-color: #004430; color: white; border-color: #003320; }
        tr:nth-child(even) { background-color: #f9f9f9; }
        tr:hover { background-color: #f1f1f1; }
        input, select { width: 100%; padding: 10px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; font-size: 14px; }
        input:focus, select:focus { border-color: #004430; outline: none; }
        button { padding: 8px 12px; border: none; border-radius: 4px; cursor: pointer; font-weight: 600; color: white; display: inline-block; margin-bottom: 4px; width: 100%; }
        .btn-edit { background: #0056b3; }
        .btn-edit:hover { background: #004085; }
        .btn-delete { background: #dc3545; }
        .btn-delete:hover { background: #c82333; }
        .alert { padding: 15px; margin-bottom: 20px; border-radius: 6px; font-weight: 500; font-size: 15px; }
        .alert-success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .alert-error { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
        .help-text { font-size: 12px; color: #777; margin-top: 4px; display: block; }
    </style>
</head>
<body>

<div class="container">
    <h2>👥 Gérer les Administrateurs</h2>
    <p class="warning">
        <i>⚠️ <b>Important concernant les mots de passe</b> : Pour des raisons strictes de sécurité cryptographique, il est <b>impossible d'afficher les mots de passe actuels en texte clair</b>.<br>
        Toutefois, si un administrateur a oublié son mot de passe, vous pouvez simplement écrire un nouveau mot de passe dans sa case et cliquer sur "Sauvegarder". Laissez la case vide si vous ne souhaitez modifier que son Nom ou son Référentiel de Rôle.<br><br>
        🔴 <b>N'oubliez pas de supprimer ce fichier (<code>manage_admins.php</code>) de votre espace Hostinger dès que vous avez terminé.</b></i>
    </p>

    <?php echo $message; ?>

    <table>
        <thead>
            <tr>
                <th style="width: 5%;">ID</th>
                <th style="width: 18%;">Nom complet</th>
                <th style="width: 20%;">Email</th>
                <th style="width: 20%;">Rôle</th>
                <th style="width: 22%;">Mot de passe <i>(optionnel)</i></th>
                <th style="width: 15%;">Actions</th>
            </tr>
        </thead>
        <tbody>
            <?php foreach($admins as $admin): ?>
            <tr id="row-<?php echo $admin['id']; ?>">
                <form method="POST">
                    <input type="hidden" name="id" value="<?php echo htmlspecialchars($admin['id']); ?>">
                    <td><b><?php echo htmlspecialchars($admin['id']); ?></b></td>
                    <td>
                        <input type="text" name="nom" value="<?php echo htmlspecialchars($admin['nom_complet']); ?>" required>
                    </td>
                    <td>
                        <input type="email" name="email" value="<?php echo htmlspecialchars($admin['email']); ?>" required>
                    </td>
                    <td>
                        <select name="role">
                            <option value="admin" <?php if($admin['role'] == 'admin') echo 'selected'; ?>>Administrateur Inscriptions</option>
                            <option value="super_admin" <?php if($admin['role'] == 'super_admin') echo 'selected'; ?>>Super Administrateur</option>
                            <option value="validateur" <?php if($admin['role'] == 'validateur') echo 'selected'; ?>>Validateur</option>
                            <option value="logistique" <?php if($admin['role'] == 'logistique') echo 'selected'; ?>>Logistique</option>
                        </select>
                    </td>
                    <td>
                        <input type="text" name="password" placeholder="Taper pour modifier le mdp">
                        <span class="help-text">Laisser vide pour ne pas le changer</span>
                    </td>
                    <td>
                        <button type="submit" name="action" value="edit" class="btn-edit">✅ Sauvegarder</button>
                        <button type="submit" name="action" value="delete" class="btn-delete" onclick="return confirm('Êtes-vous absolument certain de vouloir supprimer <?php echo htmlspecialchars(addslashes($admin['nom_complet'])); ?> ? Il ne pourra plus se connecter.');">🗑️ Supprimer</button>
                    </td>
                </form>
            </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
</div>

</body>
</html>
