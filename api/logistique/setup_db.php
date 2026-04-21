<?php
require_once __DIR__ . '/../cors.php';
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../config/database.php';

try {
    $database = new Database();
    $db = $database->getConnection();

    // 1. Créer la table `hotels` si elle n'existe pas
    $query = "
    CREATE TABLE IF NOT EXISTS `hotels` (
        `id` VARCHAR(50) PRIMARY KEY,
        `name` VARCHAR(100) NOT NULL,
        `category` ENUM('A', 'B', 'C', 'D') NOT NULL,
        `stars` INT NOT NULL,
        `description` TEXT,
        `priceFCFA` INT NOT NULL,
        `priceUSD` INT NOT NULL,
        `image` VARCHAR(255) NOT NULL,
        `recommended` TINYINT(1) DEFAULT 0,
        `actif` TINYINT(1) DEFAULT 1,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";
    
    $db->exec($query);

    // 2. Vérifier si on a déjà des hôtels, sinon insérer les données par défaut de constants.tsx
    $check = $db->query("SELECT COUNT(*) as count FROM hotels");
    $row = $check->fetch(PDO::FETCH_ASSOC);

    if ($row['count'] == 0) {
        $hotels = [
            // Categorie A
            ['id' => 'radisson', 'name' => 'Radisson Blu M\'bamou Palace Hotel', 'category' => 'A', 'stars' => 5, 'description' => 'Un oasis de luxe sur les rives du fleuve Congo', 'priceFCFA' => 200000, 'priceUSD' => 333, 'image' => 'image_hotel/radisson.jpg', 'recommended' => 1],
            ['id' => 'kempinski', 'name' => 'Kempinski Hotel Brazzaville', 'category' => 'A', 'stars' => 5, 'description' => 'Élégance européenne au cœur de la ville', 'priceFCFA' => 195000, 'priceUSD' => 325, 'image' => 'image_hotel/kempinski.webp', 'recommended' => 0],
            ['id' => 'lancaster', 'name' => 'Grand Landcaster Brazzaville', 'category' => 'A', 'stars' => 5, 'description' => 'Le summum de l\'élégance au centre-ville', 'priceFCFA' => 180000, 'priceUSD' => 300, 'image' => 'image_hotel/Grand_Landcaster.jpg', 'recommended' => 0],
            ['id' => 'elbo', 'name' => 'Elbo Suit', 'category' => 'A', 'stars' => 5, 'description' => 'Suites luxueuses avec services VIP', 'priceFCFA' => 190000, 'priceUSD' => 317, 'image' => 'image_hotel/Elbo_Suit.webp', 'recommended' => 0],
            ['id' => 'pefaco', 'name' => 'Pefaco Hôtel Maya-Maya', 'category' => 'A', 'stars' => 5, 'description' => 'Luxe 5 étoiles face à l\'aéroport avec service VIP complet', 'priceFCFA' => 175000, 'priceUSD' => 292, 'image' => 'image_hotel/pefaco.jpg', 'recommended' => 0],
            
            // Categorie B
            ['id' => 'ghs', 'name' => 'GHS Hotel', 'category' => 'B', 'stars' => 4, 'description' => 'Hôtel moderne en centre-ville avec équipements de conférence', 'priceFCFA' => 120000, 'priceUSD' => 200, 'image' => 'image_hotel/GHS.jpg', 'recommended' => 1],
            ['id' => 'mikhaels', 'name' => 'Mikhael\'s Hotel', 'category' => 'B', 'stars' => 4, 'description' => 'Design contemporain et service personnalisé', 'priceFCFA' => 110000, 'priceUSD' => 183, 'image' => 'image_hotel/mikhaels.gif', 'recommended' => 0],
            ['id' => 'olympic', 'name' => 'Olympics Palace', 'category' => 'B', 'stars' => 4, 'description' => 'Hôtel historique offrant une vue imprenable sur la ville', 'priceFCFA' => 100000, 'priceUSD' => 167, 'image' => 'image_hotel/Olympics.jpg', 'recommended' => 0],
            
            // Categorie C
            ['id' => 'leon', 'name' => 'LEON HOTEL', 'category' => 'C', 'stars' => 3, 'description' => 'Confortable et économique pour un séjour serein', 'priceFCFA' => 45000, 'priceUSD' => 75, 'image' => 'image_hotel/LEON.jpg', 'recommended' => 0],
            ['id' => 'edmonds', 'name' => 'EDMONDS HOTEL', 'category' => 'C', 'stars' => 3, 'description' => 'Ambiance familiale et services essentiels', 'priceFCFA' => 40000, 'priceUSD' => 67, 'image' => 'image_hotel/EDMONDS.jpg', 'recommended' => 0],
            ['id' => 'murex', 'name' => 'MUREX HOTEL', 'category' => 'C', 'stars' => 3, 'description' => 'Hôtel fonctionnel avec bon rapport qualité-prix', 'priceFCFA' => 38000, 'priceUSD' => 63, 'image' => 'image_hotel/MUREX.jpg', 'recommended' => 0],
            ['id' => 'kingmaya', 'name' => 'KING MAYA HOTEL', 'category' => 'C', 'stars' => 3, 'description' => 'Proche des commodités et des transports', 'priceFCFA' => 42000, 'priceUSD' => 70, 'image' => 'image_hotel/KING_MAYA.webp', 'recommended' => 0],
            ['id' => 'laroche', 'name' => 'LA ROCHE HOTEL', 'category' => 'C', 'stars' => 3, 'description' => 'Cadre agréable et personnel accueillant', 'priceFCFA' => 35000, 'priceUSD' => 58, 'image' => 'image_hotel/ROCHE.jpg', 'recommended' => 0],
            ['id' => 'hippocamp', 'name' => 'Hippocamp HOTEL', 'category' => 'C', 'stars' => 3, 'description' => 'Atmosphère unique avec un jardin tropical', 'priceFCFA' => 37000, 'priceUSD' => 62, 'image' => 'image_hotel/Hippocamp.jpg', 'recommended' => 0],
            ['id' => 'easyhome', 'name' => 'EASY HOME', 'category' => 'C', 'stars' => 2, 'description' => 'Solution économique pour les longs séjours', 'priceFCFA' => 30000, 'priceUSD' => 50, 'image' => 'image_hotel/EASY_HOME.jpg', 'recommended' => 0],

            // Categorie D
            ['id' => 'verda', 'name' => 'VERDA POLITAN HOTEL', 'category' => 'D', 'stars' => 2, 'description' => 'Hébergement économique et pratique', 'priceFCFA' => 35000, 'priceUSD' => 58, 'image' => 'image_hotel/VERDA_POLITAN.jpg', 'recommended' => 0],
            ['id' => 'gardenia', 'name' => 'GARDENIA HOTEL', 'category' => 'D', 'stars' => 2, 'description' => 'Petit hôtel convivial avec jardin', 'priceFCFA' => 32000, 'priceUSD' => 53, 'image' => 'image_hotel/GARDENIA.webp', 'recommended' => 0],
            ['id' => 'brazza', 'name' => 'BRAZZA HOTEL', 'category' => 'D', 'stars' => 2, 'description' => 'Hôtel typique au cœur de Brazzaville', 'priceFCFA' => 30000, 'priceUSD' => 50, 'image' => 'image_hotel/BRAZZA.webp', 'recommended' => 0],
            ['id' => 'royal', 'name' => 'ROYAL HOTEL', 'category' => 'D', 'stars' => 2, 'description' => 'Confort basique à prix abordable', 'priceFCFA' => 28000, 'priceUSD' => 47, 'image' => 'image_hotel/ROYAL.jpg', 'recommended' => 0],
            ['id' => 'aeroport', 'name' => 'HOTEL DE L\'AEROPORT', 'category' => 'D', 'stars' => 2, 'description' => 'Idéal pour les arrivées et départs tardifs', 'priceFCFA' => 25000, 'priceUSD' => 42, 'image' => 'image_hotel/AEROPORT.webp', 'recommended' => 0],
        ];

        $stmt = $db->prepare("INSERT INTO hotels (id, name, category, stars, description, priceFCFA, priceUSD, image, recommended) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
        foreach ($hotels as $h) {
            $stmt->execute([
                $h['id'], $h['name'], $h['category'], $h['stars'], $h['description'], $h['priceFCFA'], $h['priceUSD'], $h['image'], $h['recommended']
            ]);
        }
    }

    // 3. Modifier la colonne `role` de la table `administrateurs`
    $db->exec("ALTER TABLE administrateurs MODIFY COLUMN role ENUM('super_admin','admin','validateur','logistique') DEFAULT 'admin'");

    // 4. Ajouter l'admin logistique (mot de passe par defaut : Logistique2026!)
    // Hash généré pour 'Logistique2026!'
    $logistique_hash = password_hash('Logistique2026!', PASSWORD_BCRYPT);
    $check_admin = $db->query("SELECT COUNT(*) as count FROM administrateurs WHERE role = 'logistique'");
    $row_admin = $check_admin->fetch(PDO::FETCH_ASSOC);

    if ($row_admin['count'] == 0) {
        $stmtAdmin = $db->prepare("INSERT INTO administrateurs (nom_complet, email, mot_de_passe, role) VALUES (?, ?, ?, ?)");
        $stmtAdmin->execute([
            'Admin Logistique',
            'logistique@conat-ayf.com',
            $logistique_hash,
            'logistique'
        ]);
    }

    echo json_encode(["success" => true, "message" => "Base de données préparée avec succès !"]);

} catch (Exception $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
?>
