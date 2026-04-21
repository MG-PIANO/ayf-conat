<?php
// badge_info.php
require_once 'api/config/database.php';
require_once 'api/url_helper.php';

$inscription_id = $_GET['id'] ?? null;

if (!$inscription_id) {
    die("<h1>ERREUR: Accès non autorisé</h1>");
}

$database = new Database();
$db = $database->getConnection();

$stmt = $db->prepare("SELECT * FROM inscriptions WHERE id = :id");
$stmt->execute([':id' => $inscription_id]);
$data = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$data) {
    die("<h1>ERREUR: Participant non trouvé</h1>");
}

// Check if payment is validated
$is_paye = ($data['statut_paiement'] === 'paye');
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Vérification Badge - AYF CONAT 2026</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;900&family=Outfit:wght@300;400;700;900&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Outfit', sans-serif; background-color: #0F172A; }
    </style>
</head>
<body class="text-white min-h-screen flex items-center justify-center p-4">

    <div class="max-w-md w-full bg-slate-800 rounded-3xl overflow-hidden shadow-2xl border border-white/5">
        <!-- Status Header -->
        <div class="h-4 bg-gradient-to-r <?php echo $is_paye ? 'from-emerald-500 to-teal-500' : 'from-amber-500 to-red-500'; ?>"></div>
        
        <div class="p-8">
            <div class="text-center mb-10">
                <p class="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-2">AYF CONAT 2026</p>
                <h1 class="text-3xl font-black text-white">VÉRIFICATION</h1>
                
                <?php if ($is_paye): ?>
                    <div class="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/20 text-emerald-400 rounded-full text-xs font-black uppercase">
                        <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"></path></svg>
                        Badge Validé
                    </div>
                <?php else: ?>
                    <div class="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-amber-500/20 text-amber-400 rounded-full text-xs font-black uppercase">
                        <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zm-1-4a1 1 0 112 0 1 1 0 01-2 0zm1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"></path></svg>
                        Paiement En Attente
                    </div>
                <?php endif; ?>
            </div>

            <!-- Participant Details -->
            <div class="space-y-6">
                <div class="flex items-center gap-6 p-4 bg-slate-900/50 rounded-2xl border border-white/5">
                    <div class="flex-1">
                        <p class="text-[10px] font-bold text-slate-500 uppercase">Participant</p>
                        <p class="text-xl font-bold text-white"><?php echo htmlspecialchars($data['prenom'] . ' ' . $data['nom']); ?></p>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="p-4 bg-slate-900/50 rounded-2xl border border-white/5">
                        <p class="text-[10px] font-bold text-slate-500 uppercase">Pays</p>
                        <p class="text-sm font-bold text-white"><?php echo htmlspecialchars($data['pays_residence'] ?: $data['nom_pays']); ?></p>
                    </div>
                    <div class="p-4 bg-slate-900/50 rounded-2xl border border-white/5">
                        <p class="text-[10px] font-bold text-slate-500 uppercase">ID</p>
                        <p class="text-sm font-bold text-white">#<?php echo $inscription_id; ?></p>
                    </div>
                </div>

                <div class="p-4 bg-slate-900/50 rounded-2xl border border-white/5">
                    <p class="text-[10px] font-bold text-slate-500 uppercase">Commutauté / Poste</p>
                    <p class="text-sm font-bold text-white"><?php echo htmlspecialchars($data['fonction_fgbmfi'] ?: ($data['type_inscription'] === 'nation' ? 'Délégué National' : 'Participant')); ?></p>
                </div>
            </div>

            <!-- Contact / Verify (Optional) -->
            <div class="mt-10 pt-8 border-t border-white/5">
                <p class="text-[10px] text-center text-slate-500 leading-relaxed uppercase">
                    Scanné par l'équipe d'organisation AYF CONAT 2026.<br>
                    Toute contrefaçon est passible de poursuites.
                </p>
            </div>
        </div>
    </div>

</body>
</html>
