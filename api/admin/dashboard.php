<?php
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");

require_once '../config/database.php';
require_once '../url_helper.php';

try {
    $database = new Database();
    $db = $database->getConnection();
    
    $base_url = getBaseUrl() . '/api/get_file_simple.php?file=';
    
    if (!$db) {
        throw new Exception("Erreur de connexion à la base de données");
    }
    
    // Statistiques
    $stats = [];
    
    $queries = [
        'total_inscriptions' => "SELECT COUNT(*) as total FROM inscriptions",
        'inscriptions_individuelles' => "SELECT COUNT(*) as total FROM inscriptions WHERE type_inscription = 'individuel'",
        'inscriptions_nations' => "SELECT COUNT(*) as total FROM inscriptions WHERE type_inscription = 'nation'",
        'paiements_en_attente' => "SELECT COUNT(*) as total FROM inscriptions WHERE statut_paiement = 'en_attente'",
        'paiements_valides' => "SELECT COUNT(*) as total FROM inscriptions WHERE statut_paiement = 'paye'",
        'pass_officiel' => "SELECT COUNT(*) as total FROM inscriptions WHERE pass_type = 'officiel'",
        'pass_gratuit' => "SELECT COUNT(*) as total FROM inscriptions WHERE pass_type = 'gratuit'"
    ];
    
    foreach ($queries as $key => $query) {
        $stmt = $db->query($query);
        $stats[$key] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    }
    
    // Revenu total réel basé sur les paiements
    $query = "SELECT SUM(montant_paiement) as total FROM inscriptions WHERE statut_paiement = 'paye'";
    $stmt = $db->query($query);
    $stats['revenu_total'] = floatval($stmt->fetch(PDO::FETCH_ASSOC)['total'] ?? 0);

    // Stats par pays
    $query = "SELECT pays_residence as pays, COUNT(*) as nb FROM inscriptions GROUP BY pays_residence ORDER BY nb DESC";
    $stmt = $db->query($query);
    $stats['par_pays'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Récupérer toutes les inscriptions
    $query = "SELECT 
                id, 
                type_inscription, 
                pass_type,
                chapitre_appartenance,
                fonction_fgbmfi,
                profession_principale,
                entreprise,
                COALESCE(nom, '') as nom, 
                COALESCE(prenom, '') as prenom, 
                COALESCE(email, email_officiel, '') as email,
                COALESCE(pays_residence, nom_pays, 'Non spécifié') as pays,
                statut_paiement, 
                date_creation,
                montant_paiement,
                preuve_paiement,
                photo_passeport,
                document_passeport,
                qr_code_path,
                badge_path
              FROM inscriptions 
              ORDER BY date_creation DESC";
    
    $stmt = $db->prepare($query);
    $stmt->execute();
    $inscriptions = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // URLs simplifiées - plus besoin de paramètre type !
    $base_url = getBaseUrl() . '/api/get_file_simple.php?file=';
    
    foreach ($inscriptions as &$inscription) {
        $inscription['nom_complet'] = trim($inscription['prenom'] . ' ' . $inscription['nom']);
        if (empty($inscription['nom_complet'])) {
            $inscription['nom_complet'] = $inscription['type_inscription'] === 'nation' ? 'Délégation nationale' : 'Non renseigné';
        }
        
        $inscription['date_formatee'] = date('d/m/Y H:i', strtotime($inscription['date_creation']));
        
        // URLs simplifiées - plus besoin de paramètre type !
        $inscription['photo_url'] = $inscription['photo_passeport'] ? $base_url . urlencode($inscription['photo_passeport']) : null;
        $inscription['document_url'] = $inscription['document_passeport'] ? $base_url . urlencode($inscription['document_passeport']) : null;
        $inscription['preuve_url'] = $inscription['preuve_paiement'] ? $base_url . urlencode($inscription['preuve_paiement']) : null;
        $inscription['qr_url'] = $inscription['qr_code_path'] ? $base_url . urlencode($inscription['qr_code_path']) : null;
        $inscription['badge_url'] = $inscription['badge_path'] ? $base_url . urlencode($inscription['badge_path']) : null;
    }
    
    echo json_encode([
        'success' => true,
        'stats' => $stats,
        'inscriptions' => $inscriptions
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>