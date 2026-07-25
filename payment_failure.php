<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Échec du Paiement - AYF & CONAT 2026</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Plus Jakarta Sans', sans-serif; }
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-10px); }
            75% { transform: translateX(10px); }
        }
        .animate-shake { animation: shake 0.5s ease-in-out; }
    </style>
</head>
<body class="bg-[#0A192F] text-white min-h-screen flex items-center justify-center p-4">
    <div class="max-w-2xl w-full bg-slate-800/50 rounded-[2.5rem] border border-white/5 overflow-hidden shadow-2xl animate-shake">
        <div class="p-8 md:p-12 text-center">
            <div class="w-24 h-24 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto mb-8">
                <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
            </div>

            <h1 class="text-3xl md:text-4xl font-black mb-4">Paiement Échoué</h1>
            <p class="text-slate-400 text-lg mb-8 leading-relaxed">
                Désolé, votre transaction n'a pas pu être finalisée. Cela peut être dû à un solde insuffisant, une erreur de saisie ou un refus de votre banque.
            </p>

            <div class="bg-red-500/10 rounded-2xl p-6 mb-10 border border-red-500/20 text-left">
                <h2 class="text-xs font-bold text-red-400 uppercase tracking-widest mb-2">Conseils pour réessayer :</h2>
                <ul class="text-sm text-slate-300 space-y-2">
                    <li class="flex items-start gap-2">
                        <span class="text-red-400">•</span>
                        Vérifiez que vos plafonds de paiement par carte sont suffisants.
                    </li>
                    <li class="flex items-start gap-2">
                        <span class="text-red-400">•</span>
                        Assurez-vous que votre carte est autorisée pour les paiements en ligne internationaux.
                    </li>
                    <li class="flex items-start gap-2">
                        <span class="text-red-400">•</span>
                        Vous pouvez également essayer de payer via Mobile Money (MTN ou Airtel).
                    </li>
                </ul>
            </div>

            <div class="flex flex-col sm:flex-row gap-4 justify-center">
                <a href="/#formulaire" class="px-10 py-4 bg-blue-600 text-white font-black rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-all">
                    RÉESSAYER LE PAIEMENT
                </a>
                <a href="/" class="px-10 py-4 bg-slate-700 text-slate-300 font-bold rounded-xl hover:bg-slate-600 transition-all">
                    RETOUR À L'ACCUEIL
                </a>
            </div>
        </div>
    </div>
</body>
</html>
