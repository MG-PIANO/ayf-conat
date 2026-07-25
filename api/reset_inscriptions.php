<?php
// Fichier: conat_ayf/api/reset_inscriptions.php
// ATTENTION : À utiliser uniquement pour le développement ou les tests. Supprimez ce fichier en production !

require_once __DIR__ . '/config/database.php';

$message = null;
$error = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    
    try {
        $database = new Database();
        $db = $database->getConnection();
        
        if ($action === 'reset_inscriptions') {
            // Vider la table des inscriptions
            $query = "TRUNCATE TABLE inscriptions";
            $stmt = $db->prepare($query);
            if ($stmt->execute()) {
                $message = "La table <strong>inscriptions</strong> a été vidée avec succès. Tous les ID ont été réinitialisés à 1.";
            } else {
                throw new Exception("Erreur lors de la réinitialisation de la table inscriptions.");
            }
        } elseif ($action === 'reset_transactions') {
            // Vider la table des transactions_paiement
            // On vérifie d'abord si elle existe
            $tableCheck = $db->query("SHOW TABLES LIKE 'transactions_paiement'");
            if ($tableCheck->rowCount() > 0) {
                $query = "TRUNCATE TABLE transactions_paiement";
                $stmt = $db->prepare($query);
                if ($stmt->execute()) {
                    $message = "La table <strong>transactions_paiement</strong> a été vidée avec succès. Tous les ID ont été réinitialisés à 1.";
                } else {
                    throw new Exception("Erreur lors de la réinitialisation de la table transactions_paiement.");
                }
            } else {
                $error = "La table <strong>transactions_paiement</strong> n'existe pas encore dans la base de données. Exécutez d'abord la migration.";
            }
        } else {
            $error = "Action non reconnue.";
        }
    } catch (Exception $e) {
        $error = "Erreur de base de données : " . $e->getMessage();
    }
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Administration - Réinitialisation Base de Données</title>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --bg-color: #0b0f19;
            --card-bg: rgba(255, 255, 255, 0.03);
            --card-border: rgba(255, 255, 255, 0.08);
            --text-color: #f3f4f6;
            --text-muted: #9ca3af;
            --primary: #6366f1;
            --danger: #ef4444;
            --success: #10b981;
            --warning: #f59e0b;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            font-family: 'Outfit', sans-serif;
            background-color: var(--bg-color);
            color: var(--text-color);
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            padding: 20px;
            background-image: radial-gradient(circle at 10% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 40%),
                              radial-gradient(circle at 90% 80%, rgba(239, 68, 68, 0.1) 0%, transparent 45%);
        }

        .container {
            width: 100%;
            max-width: 650px;
            background: var(--card-bg);
            border: 1px solid var(--card-border);
            border-radius: 24px;
            padding: 40px;
            backdrop-filter: blur(12px);
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }

        .header {
            text-align: center;
            margin-bottom: 30px;
        }

        .header h1 {
            font-size: 28px;
            font-weight: 700;
            margin-bottom: 10px;
            background: linear-gradient(135deg, #fff 0%, #a5b4fc 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        .header p {
            color: var(--text-muted);
            font-size: 15px;
        }

        .warning-banner {
            background: rgba(245, 158, 11, 0.1);
            border: 1px solid rgba(245, 158, 11, 0.2);
            color: var(--warning);
            border-radius: 12px;
            padding: 15px 20px;
            font-size: 14px;
            margin-bottom: 30px;
            line-height: 1.5;
            display: flex;
            align-items: flex-start;
            gap: 12px;
        }

        .warning-banner svg {
            flex-shrink: 0;
            margin-top: 2px;
        }

        .alert {
            border-radius: 12px;
            padding: 16px 20px;
            margin-bottom: 30px;
            font-size: 15px;
            line-height: 1.5;
            animation: fadeIn 0.3s ease-out;
        }

        .alert-success {
            background: rgba(16, 185, 129, 0.1);
            border: 1px solid rgba(16, 185, 129, 0.2);
            color: #34d399;
        }

        .alert-danger {
            background: rgba(239, 68, 68, 0.1);
            border: 1px solid rgba(239, 68, 68, 0.2);
            color: #fca5a5;
        }

        .card-grid {
            display: grid;
            grid-template-columns: 1fr;
            gap: 20px;
        }

        .card {
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid rgba(255, 255, 255, 0.05);
            border-radius: 16px;
            padding: 24px;
            transition: all 0.3s ease;
        }

        .card:hover {
            border-color: rgba(255, 255, 255, 0.1);
            transform: translateY(-2px);
        }

        .card h2 {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 8px;
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .card-inscriptions h2 {
            color: #a5b4fc;
        }

        .card-transactions h2 {
            color: #fca5a5;
        }

        .card p {
            font-size: 14px;
            color: var(--text-muted);
            line-height: 1.5;
            margin-bottom: 20px;
        }

        .btn {
            width: 100%;
            padding: 12px 20px;
            font-family: inherit;
            font-size: 14px;
            font-weight: 600;
            border-radius: 10px;
            border: none;
            cursor: pointer;
            transition: all 0.2s ease;
            display: inline-flex;
            justify-content: center;
            align-items: center;
            gap: 8px;
        }

        .btn-danger {
            background: var(--danger);
            color: white;
            box-shadow: 0 4px 12px rgba(239, 68, 68, 0.2);
        }

        .btn-danger:hover {
            background: #dc2626;
            box-shadow: 0 6px 16px rgba(239, 68, 68, 0.3);
            transform: translateY(-1px);
        }

        .btn-secondary {
            background: #374151;
            color: var(--text-color);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .btn-secondary:hover {
            background: #4b5563;
            transform: translateY(-1px);
        }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 480px) {
            .container {
                padding: 24px;
            }
        }
    </style>
</head>
<body>

<div class="container">
    <div class="header">
        <h1>🛠️ Outils de Réinitialisation</h1>
        <p>Base de données : conat_ayf</p>
    </div>

    <div class="warning-banner">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
        <span><strong>Attention :</strong> Ces actions sont destructives et irréversibles. Veillez à sauvegarder vos données avant de procéder en production.</span>
    </div>

    <?php if ($message): ?>
        <div class="alert alert-success">
            <?php echo $message; ?>
        </div>
    <?php endif; ?>

    <?php if ($error): ?>
        <div class="alert alert-danger">
            <?php echo $error; ?>
        </div>
    <?php endif; ?>

    <div class="card-grid">
        <!-- Section Inscriptions -->
        <div class="card card-inscriptions">
            <h2>📝 Table Inscriptions</h2>
            <p>Supprime toutes les fiches d'inscription (inclus les virements bancaires et les informations associées). L'identifiant (ID) repartira à 1.</p>
            <form method="POST" onsubmit="return confirm('Êtes-vous absolument sûr de vouloir supprimer TOUTES les inscriptions ? Cette action est irréversible.');">
                <input type="hidden" name="action" value="reset_inscriptions">
                <button type="submit" class="btn btn-danger">
                    Vider les inscriptions
                </button>
            </form>
        </div>

        <!-- Section Transactions -->
        <div class="card card-transactions">
            <h2>💳 Table Transactions</h2>
            <p>Supprime l'historique complet des paiements (Mobile Money et Cartes Bancaires via WortisPay). L'identifiant (ID) de transaction repartira à 1.</p>
            <form method="POST" onsubmit="return confirm('Êtes-vous absolument sûr de vouloir supprimer TOUTES les transactions de paiement ? Cette action est irréversible.');">
                <input type="hidden" name="action" value="reset_transactions">
                <button type="submit" class="btn btn-secondary">
                    Vider les transactions
                </button>
            </form>
        </div>
    </div>
</div>

</body>
</html>
