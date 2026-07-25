<?php
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");
require_once '../config/database.php';

try {
    $database = new Database();
    $db = $database->getConnection();

    // ─── Vérifier si la table transactions_paiement existe ───
    $tableCheck = $db->query("SHOW TABLES LIKE 'transactions_paiement'");
    $tableExists = $tableCheck->rowCount() > 0;

    if (!$tableExists) {
        // Fallback sur inscriptions si la table n'existe pas encore
        echo json_encode([
            'success' => false,
            'error'   => 'Table transactions_paiement introuvable. Veuillez exécuter api/migration_transactions.php d\'abord.'
        ]);
        exit;
    }

    // ─── Statistiques globales depuis transactions_paiement ───
    $stmt = $db->query("SELECT COUNT(*) as total FROM transactions_paiement");
    $total = intval($stmt->fetch(PDO::FETCH_ASSOC)['total']);

    $stmt = $db->query("SELECT COUNT(*) as nb FROM transactions_paiement WHERE statut = 'reussi'");
    $reussies = intval($stmt->fetch(PDO::FETCH_ASSOC)['nb']);

    $stmt = $db->query("SELECT COUNT(*) as nb FROM transactions_paiement WHERE statut = 'en_attente'");
    $attente = intval($stmt->fetch(PDO::FETCH_ASSOC)['nb']);

    $stmt = $db->query("SELECT COUNT(*) as nb FROM transactions_paiement WHERE statut = 'echoue' OR statut = 'annule'");
    $echouees = intval($stmt->fetch(PDO::FETCH_ASSOC)['nb']);

    // Volume total réel (seulement les réussies)
    $stmt = $db->query("SELECT COALESCE(SUM(montant), 0) as total FROM transactions_paiement WHERE statut = 'reussi'");
    $volume = floatval($stmt->fetch(PDO::FETCH_ASSOC)['total']);

    // Montant moyen
    $montant_moyen = $reussies > 0 ? round($volume / $reussies) : 0;

    // ─── Volume et transactions PAR RÉSEAU ───
    $stmt = $db->query("
        SELECT reseau, 
               COUNT(*) as nb_transactions,
               COALESCE(SUM(CASE WHEN statut='reussi' THEN montant ELSE 0 END), 0) as volume_reussi,
               COUNT(CASE WHEN statut='reussi' THEN 1 END) as nb_reussies,
               COUNT(CASE WHEN statut='echoue' THEN 1 END) as nb_echouees
        FROM transactions_paiement 
        GROUP BY reseau
    ");
    $rows_reseau = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $reseaux = [
        'MTN'    => ['transactions' => 0, 'volume' => 0, 'reussies' => 0, 'echouees' => 0],
        'AIRTEL' => ['transactions' => 0, 'volume' => 0, 'reussies' => 0, 'echouees' => 0],
        'CB'     => ['transactions' => 0, 'volume' => 0, 'reussies' => 0, 'echouees' => 0],
    ];

    foreach ($rows_reseau as $row) {
        $r = strtoupper($row['reseau']);
        if (array_key_exists($r, $reseaux)) {
            $reseaux[$r] = [
                'transactions' => intval($row['nb_transactions']),
                'volume'       => floatval($row['volume_reussi']),
                'reussies'     => intval($row['nb_reussies']),
                'echouees'     => intval($row['nb_echouees']),
            ];
        } else {
            // INCONNU → ajouter dans MTN par défaut
            $reseaux['MTN']['transactions'] += intval($row['nb_transactions']);
        }
    }

    // ─── Taux de réussite par réseau ───
    foreach ($reseaux as $key => &$val) {
        $val['taux'] = $val['transactions'] > 0 
            ? round(($val['reussies'] / $val['transactions']) * 100) 
            : 0;
    }

    // ─── Statistiques financières (Devises & Commissions) ───
    $stmt_finances = $db->query("
        SELECT 
            devise as devise_calc,
            COALESCE(SUM(montant), 0) as total_brut,
            COALESCE(SUM(montant_commission), 0) as total_commission,
            COALESCE(SUM(montant_net), 0) as total_net
        FROM transactions_paiement
        WHERE statut = 'reussi'
        GROUP BY devise
    ");
    $rows_finances = $stmt_finances->fetchAll(PDO::FETCH_ASSOC);

    $finances = [
        'EUR' => ['brut' => 0, 'commission' => 0, 'net' => 0],
        'XAF' => ['brut' => 0, 'commission' => 0, 'net' => 0],
        'USD' => ['brut' => 0, 'commission' => 0, 'net' => 0]
    ];
    foreach ($rows_finances as $rf) {
        $dev = strtoupper($rf['devise_calc']);
        if (!isset($finances[$dev])) $finances[$dev] = ['brut' => 0, 'commission' => 0, 'net' => 0];
        $finances[$dev] = [
            'brut' => floatval($rf['total_brut']),
            'commission' => floatval($rf['total_commission']),
            'net' => floatval($rf['total_net'])
        ];
    }

    // ─── Liste des transactions détaillées ───
    $stmt = $db->query("
        SELECT 
            t.id,
            t.reference,
            t.transaction_id_wortis,
            t.nom_client,
            t.telephone,
            t.montant,
            t.taux_commission,
            t.montant_commission,
            t.montant_net,
            t.devise,
            t.methode_paiement,
            t.reseau,
            t.statut,
            t.type_inscription,
            t.date_creation,
            t.date_maj,
            i.prenom,
            i.nom,
            i.email
        FROM transactions_paiement t
        LEFT JOIN inscriptions i ON t.inscription_id = i.id
        ORDER BY t.date_creation DESC
        LIMIT 200
    ");
    $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'stats'   => [
            'total'         => $total,
            'reussies'      => $reussies,
            'attente'       => $attente,
            'echouees'      => $echouees,
            'volume'        => $volume,
            'montant_moyen' => $montant_moyen,
            'taux_reussite' => $total > 0 ? round(($reussies / $total) * 100) : 0,
            'reseaux'       => $reseaux,
            'finances'      => $finances
        ],
        'transactions' => $transactions
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>
