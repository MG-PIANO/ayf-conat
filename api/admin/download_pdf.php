<?php
// api/admin/download_pdf.php
ini_set('display_errors', 0); // Disable to avoid corrupting PDF with PHP warnings
error_reporting(0);

require_once __DIR__ . '/../../vendor/autoload.php';
require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/database.php';

try {
    $database = new Database();
    $db = $database->getConnection();
    if (!$db) {
        throw new Exception("Connexion à la base de données impossible");
    }

    $filter = isset($_GET['filter']) ? $_GET['filter'] : 'paid';

    if ($filter === 'congo') {
        $title = "Rapport des Inscriptions - Congo Brazzaville (Payés)";
        $query = "SELECT 
                    id, 
                    COALESCE(nom, '') as nom, 
                    COALESCE(prenom, '') as prenom, 
                    COALESCE(email, email_officiel, '') as email,
                    telephone_principal as telephone,
                    COALESCE(NULLIF(chapitre_appartenance, ''), NULLIF(profession_principale, ''), 'Non spécifié') as chapitre,
                    COALESCE(NULLIF(fonction_fgbmfi, ''), NULLIF(entreprise, ''), 'Non spécifiée') as fonction,
                    statut_paiement,
                    pass_type
                  FROM inscriptions 
                  WHERE pays_residence IN ('Congo (Brazzaville)', 'Congo (Republic of the Congo)', 'Congo Brazzaville')
                    AND statut_paiement = 'paye'
                  ORDER BY chapitre_appartenance, date_creation DESC";
    } elseif ($filter === 'paid') {
        $title = "Rapport des Inscriptions - Participants Payés";
        $query = "SELECT 
                    id, 
                    COALESCE(nom, '') as nom, 
                    COALESCE(prenom, '') as prenom, 
                    COALESCE(email, email_officiel, '') as email,
                    telephone_principal as telephone,
                    COALESCE(pays_residence, nom_pays, 'Non spécifié') as pays,
                    COALESCE(NULLIF(chapitre_appartenance, ''), NULLIF(profession_principale, ''), 'Non spécifié') as chapitre,
                    COALESCE(NULLIF(fonction_fgbmfi, ''), NULLIF(entreprise, ''), 'Non spécifiée') as fonction,
                    statut_paiement,
                    pass_type
                  FROM inscriptions 
                  WHERE statut_paiement = 'paye'
                  ORDER BY date_creation DESC";
    } else {
        $title = "Rapport Global des Inscriptions";
        $query = "SELECT 
                    id, 
                    COALESCE(nom, '') as nom, 
                    COALESCE(prenom, '') as prenom, 
                    COALESCE(email, email_officiel, '') as email,
                    telephone_principal as telephone,
                    COALESCE(pays_residence, nom_pays, 'Non spécifié') as pays,
                    COALESCE(NULLIF(chapitre_appartenance, ''), NULLIF(profession_principale, ''), 'Non spécifié') as chapitre,
                    COALESCE(NULLIF(fonction_fgbmfi, ''), NULLIF(entreprise, ''), 'Non spécifiée') as fonction,
                    statut_paiement,
                    pass_type
                  FROM inscriptions 
                  ORDER BY date_creation DESC";
    }

    $stmt = $db->prepare($query);
    $stmt->execute();
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Create new PDF document
    // Page size A4, landscape for tabular reports
    $pdf = new TCPDF('L', PDF_UNIT, 'A4', true, 'UTF-8', false);

    // Set document information
    $pdf->SetCreator(PDF_CREATOR);
    $pdf->SetAuthor('AYF CONAT 2026');
    $pdf->SetTitle($title);
    $pdf->SetSubject('Rapport PDF');

    // Remove default header/footer
    $pdf->setPrintHeader(false);
    $pdf->setPrintFooter(true);

    // Set margins
    $pdf->SetMargins(15, 15, 15);
    $pdf->SetAutoPageBreak(TRUE, 15);

    // Set font
    $pdf->SetFont('helvetica', '', 10);

    // Add a page
    $pdf->AddPage();

    $dateGen = date('d/m/Y H:i');
    $count = count($rows);

    $html = '
    <table border="0" cellpadding="0" cellspacing="0" style="width:100%;">
        <tr>
            <td style="width:70%;">
                <h1 style="color:#0f172a; font-size:20px; font-weight:bold; margin:0;">AYF CONAT 2026</h1>
                <p style="color:#64748b; font-size:12px; margin:2px 0 0 0;">' . $title . '</p>
            </td>
            <td style="width:30%; text-align:right; color:#64748b; font-size:10px;">
                Généré le ' . $dateGen . '<br>
                Total: <b>' . $count . ' participants</b>
            </td>
        </tr>
    </table>
    <hr style="color:#cbd5e1; margin-top:10px; margin-bottom:15px;">
    ';

    if ($filter === 'congo') {
        $html .= '
        <table border="1" cellpadding="6" cellspacing="0" style="width:100%; border-color:#cbd5e1; font-size:9px;">
            <thead>
                <tr style="background-color:#005e26; color:#ffffff; font-weight:bold; text-align:left;">
                    <th style="width:7%; text-align:center;">ID</th>
                    <th style="width:23%;">Nom complet</th>
                    <th style="width:23%;">Email</th>
                    <th style="width:14%;">Téléphone</th>
                    <th style="width:18%;">Chapitre</th>
                    <th style="width:15%;">Fonction</th>
                </tr>
            </thead>
            <tbody>';
        
        if ($count === 0) {
            $html .= '<tr><td colspan="6" style="text-align:center; color:#64748b; padding: 20px;">Aucun inscrit trouvé pour le Congo.</td></tr>';
        } else {
            foreach ($rows as $row) {
                $html .= '
                <tr>
                    <td style="text-align:center; color:#64748b; font-weight:bold;">#' . $row['id'] . '</td>
                    <td style="font-weight:bold; color:#0f172a;">' . htmlspecialchars($row['prenom'] . ' ' . $row['nom']) . '</td>
                    <td>' . htmlspecialchars($row['email']) . '</td>
                    <td>' . htmlspecialchars($row['telephone']) . '</td>
                    <td style="color:#0f172a; font-weight:bold;">' . htmlspecialchars($row['chapitre']) . '</td>
                    <td>' . htmlspecialchars($row['fonction']) . '</td>
                </tr>';
            }
        }
        $html .= '
            </tbody>
        </table>';
    } else {
        $html .= '
        <table border="1" cellpadding="6" cellspacing="0" style="width:100%; border-color:#cbd5e1; font-size:9px;">
            <thead>
                <tr style="background-color:#1e3a8a; color:#ffffff; font-weight:bold; text-align:left;">
                    <th style="width:7%; text-align:center;">ID</th>
                    <th style="width:20%;">Nom complet</th>
                    <th style="width:20%;">Email</th>
                    <th style="width:12%;">Téléphone</th>
                    <th style="width:13%;">Pays</th>
                    <th style="width:15%;">Chapitre</th>
                    <th style="width:13%;">Fonction</th>
                </tr>
            </thead>
            <tbody>';
        
        if ($count === 0) {
            $html .= '<tr><td colspan="7" style="text-align:center; color:#64748b; padding: 20px;">Aucun inscrit trouvé.</td></tr>';
        } else {
            foreach ($rows as $row) {
                $html .= '
                <tr>
                    <td style="text-align:center; color:#64748b; font-weight:bold;">#' . $row['id'] . '</td>
                    <td style="font-weight:bold; color:#0f172a;">' . htmlspecialchars($row['prenom'] . ' ' . $row['nom']) . '</td>
                    <td>' . htmlspecialchars($row['email']) . '</td>
                    <td>' . htmlspecialchars($row['telephone']) . '</td>
                    <td>' . htmlspecialchars($row['pays']) . '</td>
                    <td style="color:#0f172a;">' . htmlspecialchars($row['chapitre']) . '</td>
                    <td>' . htmlspecialchars($row['fonction']) . '</td>
                </tr>';
            }
        }
        $html .= '
            </tbody>
        </table>';
    }

    $pdf->writeHTML($html, true, false, true, false, '');

    // Clear output buffer to prevent corrupting the PDF
    if (ob_get_length()) {
        ob_end_clean();
    }

    // Output PDF
    $pdf->Output($filter . '_participants_report.pdf', 'D');
    exit;

} catch (Exception $e) {
    http_response_code(500);
    echo "Erreur lors de la génération du PDF: " . $e->getMessage();
}
