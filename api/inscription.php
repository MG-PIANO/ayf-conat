<?php
require_once __DIR__ . '/cors.php';
header("Content-Type: application/json; charset=UTF-8");

error_reporting(E_ALL);
ini_set('display_errors', 0); 
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/debug_error.log');

require_once 'config/database.php';

$upload_dir = 'uploads/';
if (!file_exists($upload_dir)) {
    mkdir($upload_dir, 0777, true);
}

$response = ['success' => false, 'message' => '', 'data' => null];

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Méthode non autorisée');
    }

    $type_inscription = $_POST['type_inscription'] ?? '';

    if ($type_inscription === 'nation') {
        // Validation pour inscription NATION
        $required_fields = [
            'nom_pays',
            'nom_president_national',
            'email_officiel',
            'whatsapp_officiel'
        ];

        foreach ($required_fields as $field) {
            if (empty($_POST[$field])) {
                throw new Exception("Le champ $field est requis pour l'inscription Nation");
            }
        }

        // Nettoyage des données nation
        $nom_pays = trim($_POST['nom_pays']);
        $nom_president_national = trim($_POST['nom_president_national']);
        $email_officiel = trim($_POST['email_officiel']);
        $whatsapp_officiel = trim($_POST['whatsapp_officiel']);
        $adresse_siege = trim($_POST['adresse_siege'] ?? '');
        $site_web = trim($_POST['site_web'] ?? '');
        $langue = $_POST['langue'] ?? 'fr';

        // Validation email
        if (!filter_var($email_officiel, FILTER_VALIDATE_EMAIL)) {
            throw new Exception('Adresse email officielle invalide');
        }

        // Connexion à la base de données
        $database = new Database();
        $db = $database->getConnection();

        if (!$db) {
            throw new Exception('Erreur de connexion à la base de données');
        }

        // Insertion pour nation
        $query = "INSERT INTO inscriptions (
                    type_inscription,
                    nom_pays,
                    nom_president_national,
                    email_officiel,
                    whatsapp_officiel,
                    adresse_siege,
                    site_web,
                    langue,
                    statut_paiement,
                    date_creation
                  ) VALUES (
                    :type_inscription,
                    :nom_pays,
                    :nom_president_national,
                    :email_officiel,
                    :whatsapp_officiel,
                    :adresse_siege,
                    :site_web,
                    :langue,
                    'en_attente',
                    NOW()
                  )";

        $stmt = $db->prepare($query);

        $stmt->bindParam(':type_inscription', $type_inscription);
        $stmt->bindParam(':nom_pays', $nom_pays);
        $stmt->bindParam(':nom_president_national', $nom_president_national);
        $stmt->bindParam(':email_officiel', $email_officiel);
        $stmt->bindParam(':whatsapp_officiel', $whatsapp_officiel);
        $stmt->bindParam(':adresse_siege', $adresse_siege);
        $stmt->bindParam(':site_web', $site_web);
        $stmt->bindParam(':langue', $langue);

        if ($stmt->execute()) {
            $response['success'] = true;
            $response['message'] = 'Inscription nation enregistrée avec succès';
            $response['data'] = [
                'id' => $db->lastInsertId(),
                'type' => 'nation',
                'nom_pays' => $nom_pays
            ];
        }
        else {
            throw new Exception('Erreur lors de l\'enregistrement de la nation');
        }

    }
    else {
        // Validation pour inscription INDIVIDUELLE
        $required_fields = [
            'nom',
            'prenom',
            'pays_residence',
            'telephone_principal',
            'email'
        ];

        foreach ($required_fields as $field) {
            if (empty($_POST[$field])) {
                throw new Exception("Le champ $field est requis pour l'inscription individuelle");
            }
        }

        // Validation email
        if (!filter_var($_POST['email'], FILTER_VALIDATE_EMAIL)) {
            throw new Exception('Adresse email invalide');
        }

        // Gestion des fichiers
        $photo_name = null;
        $doc_name = null;
        $photo_path = null;
        $document_path = null;

        // Photo passeport (optionnel)
        if (isset($_FILES['photo_passeport']) && $_FILES['photo_passeport']['error'] === UPLOAD_ERR_OK) {
            $photo = $_FILES['photo_passeport'];
            $max_size = 2 * 1024 * 1024; // 2MB

            if ($photo['size'] > $max_size) {
                throw new Exception('La photo passeport est trop volumineuse (max 2Mo)');
            }

            $allowed_extensions = ['jpg', 'jpeg', 'png'];
            $photo_ext = strtolower(pathinfo($photo['name'], PATHINFO_EXTENSION));

            if (!in_array($photo_ext, $allowed_extensions)) {
                throw new Exception('Format de photo non autorisé. Formats acceptés: JPG, PNG');
            }

            $photo_name = 'photo_' . time() . '_' . bin2hex(random_bytes(8)) . '.' . $photo_ext;
            $photo_path = $upload_dir . $photo_name;

            if (!move_uploaded_file($photo['tmp_name'], $photo_path)) {
                throw new Exception('Erreur lors du téléchargement de la photo');
            }
        }

        // Document passeport (optionnel)
        if (isset($_FILES['document_passeport']) && $_FILES['document_passeport']['error'] === UPLOAD_ERR_OK) {
            $document = $_FILES['document_passeport'];
            $max_doc_size = 10 * 1024 * 1024; // 10MB

            if ($document['size'] > $max_doc_size) {
                throw new Exception('Le document est trop volumineux (max 10Mo)');
            }

            $doc_allowed_extensions = ['pdf', 'jpg', 'jpeg', 'png'];
            $doc_ext = strtolower(pathinfo($document['name'], PATHINFO_EXTENSION));

            if (!in_array($doc_ext, $doc_allowed_extensions)) {
                throw new Exception('Format de document non autorisé. Formats acceptés: PDF, JPG, PNG');
            }

            $doc_name = 'doc_' . time() . '_' . bin2hex(random_bytes(8)) . '.' . $doc_ext;
            $document_path = $upload_dir . $doc_name;

            if (!move_uploaded_file($document['tmp_name'], $document_path)) {
                throw new Exception('Erreur lors du téléchargement du document');
            }
        }

        // Nettoyage des données individuelles
        $nom = trim($_POST['nom'] ?? '');
        $prenom = trim($_POST['prenom'] ?? '');
        $sexe = $_POST['sexe'] ?? '';
        $date_naissance = $_POST['date_naissance'] ?? '';
        $nationalite = trim($_POST['nationalite'] ?? '');
        $type_piece_identite = $_POST['type_piece_identite'] ?? '';
        $numero_piece_identite = trim($_POST['numero_piece_identite'] ?? '');
        $date_expiration_piece = $_POST['date_expiration_piece'] ?? '';
        $pays_residence = trim($_POST['pays_residence'] ?? '');
        $ville_residence = trim($_POST['ville_residence'] ?? '');
        $telephone_principal = trim($_POST['telephone_principal'] ?? '');
        $whatsapp_identique = isset($_POST['whatsapp_identique']) ? 1 : 0;
        $whatsapp_autre = trim($_POST['whatsapp_autre'] ?? '');
        $email = trim($_POST['email']);
        $adresse_complete = trim($_POST['adresse_complete'] ?? '');
        $langue = $_POST['langue'] ?? 'fr';
        $pass_type = $_POST['pass_type'] ?? 'officiel';

        // FGBMFI
        $est_membre_fgbmfi = isset($_POST['est_membre_fgbmfi']) ? 1 : 0;
        $nation_fgbmfi = trim($_POST['nation_fgbmfi'] ?? '');
        $chapitre_appartenance = trim($_POST['chapitre_appartenance'] ?? '');
        $fonction_fgbmfi = trim($_POST['fonction_fgbmfi'] ?? '');
        $autre_fonction = trim($_POST['autre_fonction'] ?? '');

        // Professionnel
        $profession_principale = trim($_POST['profession_principale'] ?? '');
        $entreprise = trim($_POST['entreprise'] ?? '');
        $secteur_activite = trim($_POST['secteur_activite'] ?? '');
        $poste_occupe = trim($_POST['poste_occupe'] ?? '');
        $niveau_responsabilite = trim($_POST['niveau_responsabilite'] ?? '');

        // Logistique
        $date_arrivee = $_POST['date_arrivee'] ?? null;
        $date_depart = $_POST['date_depart'] ?? null;
        $assistance_hebergement = isset($_POST['assistance_hebergement']) ? 1 : 0;
        $allergies_alimentaires = trim($_POST['allergies_alimentaires'] ?? '');
        $besoin_medical = trim($_POST['besoin_medical'] ?? '');
        $urgence_nom = trim($_POST['urgence_nom'] ?? '');
        $urgence_telephone = trim($_POST['urgence_telephone'] ?? '');
        $urgence_lien = trim($_POST['urgence_lien'] ?? '');

        // Visa
        $statut_visa = $_POST['statut_visa'] ?? null;
        $procedure_visa_entamee = isset($_POST['procedure_visa_entamee']) ? 1 : 0;
        $besoin_lettre_invitation = isset($_POST['besoin_lettre_invitation']) ? 1 : 0;

        // Consentements
        $autorisation_images = isset($_POST['autorisation_images']) ? 1 : 0;
        $acceptation_stockage_donnees = isset($_POST['acceptation_stockage_donnees']) ? 1 : 0;
        $acceptation_visibilite_qr = isset($_POST['acceptation_visibilite_qr']) ? 1 : 0;

        $service_conciergerie = isset($_POST['service_conciergerie']) ? 1 : 0;

        // Connexion à la base de données
        $database = new Database();
        $db = $database->getConnection();

        if (!$db) {
            throw new Exception('Erreur de connexion à la base de données');
        }

        // Insertion pour individu
        $query = "INSERT INTO inscriptions (
                    type_inscription,
                    pass_type,
                    nom,
                    prenom,
                    sexe,
                    date_naissance,
                    nationalite,
                    type_piece_identite,
                    numero_piece_identite,
                    date_expiration_piece,
                    pays_residence,
                    ville_residence,
                    telephone_principal,
                    whatsapp_identique,
                    whatsapp_autre,
                    email,
                    adresse_complete,
                    photo_passeport,
                    est_membre_fgbmfi,
                    nation_fgbmfi,
                    chapitre_appartenance,
                    fonction_fgbmfi,
                    autre_fonction,
                    profession_principale,
                    entreprise,
                    secteur_activite,
                    poste_occupe,
                    niveau_responsabilite,
                    date_arrivee,
                    date_depart,
                    assistance_hebergement,
                    allergies_alimentaires,
                    besoin_medical,
                    urgence_nom,
                    urgence_telephone,
                    urgence_lien,
                    statut_visa,
                    procedure_visa_entamee,
                    besoin_lettre_invitation,
                    autorisation_images,
                    acceptation_stockage_donnees,
                    acceptation_visibilite_qr,
                    document_passeport,
                    service_conciergerie,
                    langue,
                    statut_paiement,
                    montant_paiement,
                    date_creation
                  ) VALUES (
                    :type_inscription,
                    :pass_type,
                    :nom,
                    :prenom,
                    :sexe,
                    :date_naissance,
                    :nationalite,
                    :type_piece_identite,
                    :numero_piece_identite,
                    :date_expiration_piece,
                    :pays_residence,
                    :ville_residence,
                    :telephone_principal,
                    :whatsapp_identique,
                    :whatsapp_autre,
                    :email,
                    :adresse_complete,
                    :photo_passeport,
                    :est_membre_fgbmfi,
                    :nation_fgbmfi,
                    :chapitre_appartenance,
                    :fonction_fgbmfi,
                    :autre_fonction,
                    :profession_principale,
                    :entreprise,
                    :secteur_activite,
                    :poste_occupe,
                    :niveau_responsabilite,
                    :date_arrivee,
                    :date_depart,
                    :assistance_hebergement,
                    :allergies_alimentaires,
                    :besoin_medical,
                    :urgence_nom,
                    :urgence_telephone,
                    :urgence_lien,
                    :statut_visa,
                    :procedure_visa_entamee,
                    :besoin_lettre_invitation,
                    :autorisation_images,
                    :acceptation_stockage_donnees,
                    :acceptation_visibilite_qr,
                    :document_passeport,
                    :service_conciergerie,
                    :langue,
                    :statut_paiement,
                    :montant_paiement,
                    NOW()
                  )";

        $stmt = $db->prepare($query);

        // Liaison des paramètres
        $montant_val = floatval($_POST['montant_paiement'] ?? 0);
        $statut_final = ($pass_type === 'gratuit') ? 'paye' : 'en_attente';

        $stmt->bindParam(':montant_paiement', $montant_val);
        $stmt->bindParam(':statut_paiement', $statut_final);
        $stmt->bindParam(':pass_type', $pass_type);
        $stmt->bindParam(':type_inscription', $type_inscription);
        $stmt->bindParam(':nom', $nom);
        $stmt->bindParam(':prenom', $prenom);
        $stmt->bindParam(':sexe', $sexe);
        $stmt->bindParam(':date_naissance', $date_naissance);
        $stmt->bindParam(':nationalite', $nationalite);
        $stmt->bindParam(':type_piece_identite', $type_piece_identite);
        $stmt->bindParam(':numero_piece_identite', $numero_piece_identite);
        $stmt->bindParam(':date_expiration_piece', $date_expiration_piece);
        $stmt->bindParam(':pays_residence', $pays_residence);
        $stmt->bindParam(':ville_residence', $ville_residence);
        $stmt->bindParam(':telephone_principal', $telephone_principal);
        $stmt->bindParam(':whatsapp_identique', $whatsapp_identique, PDO::PARAM_INT);
        $stmt->bindParam(':whatsapp_autre', $whatsapp_autre);
        $stmt->bindParam(':email', $email);
        $stmt->bindParam(':adresse_complete', $adresse_complete);
        $stmt->bindParam(':photo_passeport', $photo_name);
        $stmt->bindParam(':est_membre_fgbmfi', $est_membre_fgbmfi, PDO::PARAM_INT);
        $stmt->bindParam(':nation_fgbmfi', $nation_fgbmfi);
        $stmt->bindParam(':chapitre_appartenance', $chapitre_appartenance);
        $stmt->bindParam(':fonction_fgbmfi', $fonction_fgbmfi);
        $stmt->bindParam(':autre_fonction', $autre_fonction);
        $stmt->bindParam(':profession_principale', $profession_principale);
        $stmt->bindParam(':entreprise', $entreprise);
        $stmt->bindParam(':secteur_activite', $secteur_activite);
        $stmt->bindParam(':poste_occupe', $poste_occupe);
        $stmt->bindParam(':niveau_responsabilite', $niveau_responsabilite);
        $stmt->bindParam(':date_arrivee', $date_arrivee);
        $stmt->bindParam(':date_depart', $date_depart);
        $stmt->bindParam(':assistance_hebergement', $assistance_hebergement, PDO::PARAM_INT);
        $stmt->bindParam(':allergies_alimentaires', $allergies_alimentaires);
        $stmt->bindParam(':besoin_medical', $besoin_medical);
        $stmt->bindParam(':urgence_nom', $urgence_nom);
        $stmt->bindParam(':urgence_telephone', $urgence_telephone);
        $stmt->bindParam(':urgence_lien', $urgence_lien);
        $stmt->bindParam(':statut_visa', $statut_visa);
        $stmt->bindParam(':procedure_visa_entamee', $procedure_visa_entamee, PDO::PARAM_INT);
        $stmt->bindParam(':besoin_lettre_invitation', $besoin_lettre_invitation, PDO::PARAM_INT);
        $stmt->bindParam(':autorisation_images', $autorisation_images, PDO::PARAM_INT);
        $stmt->bindParam(':acceptation_stockage_donnees', $acceptation_stockage_donnees, PDO::PARAM_INT);
        $stmt->bindParam(':acceptation_visibilite_qr', $acceptation_visibilite_qr, PDO::PARAM_INT);
        $stmt->bindParam(':document_passeport', $doc_name);
        $stmt->bindParam(':service_conciergerie', $service_conciergerie, PDO::PARAM_INT);
        $stmt->bindParam(':langue', $langue);

        if ($stmt->execute()) {
            $last_id = $db->lastInsertId();
            $response['success'] = true;
            $response['message'] = 'Inscription individuelle enregistrée avec succès';
            $response['data'] = [
                'id' => $last_id,
                'type' => 'individuel',
                'nom' => $nom,
                'prenom' => $prenom,
                'email' => $email,
                'pass_type' => $pass_type
            ];

            // Si c'est un pass gratuit, on génère le badge tout de suite
            if ($pass_type === 'gratuit') {
                try {
                    require_once 'generate_badge.php';
                    generateBadge($last_id);
                    
                    require_once 'send_confirmation.php';
                    sendConfirmationEmail([
                        'inscription_id' => $last_id,
                        'nom_complet' => "$prenom $nom",
                        'email' => $email,
                        'type_inscription' => 'individuel',
                        'status' => 'success',
                        'data' => ['prenom' => $prenom, 'nom' => $nom]
                    ]);
                } catch (Exception $badgeErr) {
                    error_log("Erreur badge gratuit: " . $badgeErr->getMessage());
                }
            }
        }
        else {
            throw new Exception('Erreur lors de l\'enregistrement de l\'inscription individuelle');
        }
    }

}
catch (Throwable $e) {
    error_log("ERREUR API: " . $e->getMessage() . " in " . $e->getFile() . " on line " . $e->getLine());
    $response['message'] = $e->getMessage();
    http_response_code(400); 
}

echo json_encode($response);