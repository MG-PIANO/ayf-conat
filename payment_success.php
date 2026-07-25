<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Paiement Réussi - AYF & CONAT 2026</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
    <style>
        body { 
            font-family: 'Plus Jakarta Sans', sans-serif; 
            background: radial-gradient(circle at top left, #1e1b4b 0%, #0f172a 50%, #020617 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            padding: 1rem;
            margin: 0;
        }
        .glass-card {
            background: rgba(30, 41, 59, 0.7);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 2.5rem;
            width: 100%;
            max-width: 42rem;
            overflow: hidden;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
            animation: scaleIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes scaleIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .gradient-text {
            background: linear-gradient(135deg, #34d399 0%, #3b82f6 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
    </style>
</head>
<body>
    <div class="glass-card">
        <div class="p-8 md:p-12 text-center">
            <div class="w-24 h-24 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-8">
                <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path>
                </svg>
            </div>

            <h1 class="text-3xl md:text-4xl font-black mb-4 gradient-text">Paiement Réussi !</h1>
            <p class="text-slate-400 text-lg mb-8">
                Félicitations, votre inscription a été validée avec succès.
                <br><span class="text-sm">Redirection vers l'accueil en cours...</span>
            </p>
            
            <a href="/" class="inline-block px-10 py-4 bg-gradient-to-r from-blue-600 to-emerald-500 text-white font-black rounded-xl shadow-lg hover:scale-105 transition-all">
                RETOUR À L'ACCUEIL
            </a>
        </div>
    </div>

    <script>
        // Extraction des paramètres de l'URL
        const urlParams = new URLSearchParams(window.location.search);
        
        // Appel de la validation en arrière-plan (Dossier API autorisé par Hostinger)
        console.log('⏳ Validation en cours...');
        fetch('api/process_card.php?' + urlParams.toString())
            .then(response => response.text())
            .then(data => {
                console.log('✅ Validation terminée');
                // Redirection automatique après 3 secondes
                setTimeout(() => {
                    window.location.href = '/?status=success';
                }, 3000);
            })
            .catch(error => {
                console.error('❌ Erreur:', error);
                // On redirige quand même pour ne pas bloquer l'utilisateur
                setTimeout(() => {
                    window.location.href = '/?status=success';
                }, 3000);
            });
    </script>
</body>
</html>
