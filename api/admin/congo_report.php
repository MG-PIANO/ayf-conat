<?php
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . '/../config/database.php';

try {
    $database = new Database();
    $db = $database->getConnection();

    if (!$db) throw new Exception("Erreur DB");

    // Liste des inscrits du Congo
    $query = "SELECT 
                id, 
                prenom, 
                nom, 
                email, 
                telephone_principal, 
                chapitre_appartenance as chapitre,
                pass_type,
                statut_paiement,
                date_creation
              FROM inscriptions 
              WHERE pays_residence IN ('Congo (Brazzaville)', 'Congo (Republic of the Congo)', 'Congo Brazzaville')
              ORDER BY chapitre_appartenance, date_creation DESC";
    
    $stmt = $db->query($query);
    $inscriptions = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Statistiques par chapitre
    $query_stats = "SELECT 
                        chapitre_appartenance as chapitre, 
                        COUNT(*) as total,
                        SUM(CASE WHEN pass_type = 'officiel' THEN 1 ELSE 0 END) as nb_officiel,
                        SUM(CASE WHEN pass_type = 'gratuit' THEN 1 ELSE 0 END) as nb_gratuit
                    FROM inscriptions 
                    WHERE pays_residence IN ('Congo (Brazzaville)', 'Congo (Republic of the Congo)', 'Congo Brazzaville')
                    GROUP BY chapitre_appartenance
                    ORDER BY total DESC";
    $stmt_stats = $db->query($query_stats);
    $stats_chapitres = $stmt_stats->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'inscriptions' => $inscriptions,
        'stats_chapitres' => $stats_chapitres
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>
