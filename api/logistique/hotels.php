<?php
require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/database.php';

header("Content-Type: application/json; charset=UTF-8");

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];

// Helper to generate a unique ID
function slugify($text) {
    $text = preg_replace('~[^\pL\d]+~u', '-', $text);
    $text = iconv('utf-8', 'us-ascii//TRANSLIT', $text);
    $text = preg_replace('~[^-\w]+~', '', $text);
    $text = trim($text, '-');
    $text = preg_replace('~-+~', '-', $text);
    $text = strtolower($text);
    return $text;
}

try {
    if ($method === 'GET') {
        // Read all hotels
        $query = "SELECT * FROM hotels ORDER BY category ASC, stars DESC, priceFCFA DESC";
        $stmt = $db->prepare($query);
        $stmt->execute();
        
        $hotels = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            // Mettre en forme booléens
            $row['recommended'] = (bool)$row['recommended'];
            $row['actif'] = (bool)$row['actif'];
            $row['stars'] = (int)$row['stars'];
            $row['priceFCFA'] = (int)$row['priceFCFA'];
            $row['priceUSD'] = (int)$row['priceUSD'];
            $hotels[] = $row;
        }
        
        echo json_encode(["success" => true, "data" => $hotels]);
    } 
    elseif ($method === 'POST') {
        // Handle Create or Update
        $isUpdate = isset($_POST['action']) && $_POST['action'] === 'update';
        
        $id = $isUpdate ? $_POST['id'] : slugify($_POST['name']);
        $name = $_POST['name'];
        $category = $_POST['category'];
        $stars = (int)$_POST['stars'];
        $description = $_POST['description'] ?? '';
        $priceFCFA = isset($_POST['priceFCFA']) ? (int)$_POST['priceFCFA'] : 0;
        $priceUSD = isset($_POST['priceUSD']) ? (int)$_POST['priceUSD'] : 0;
        $website = $_POST['website'] ?? null;
        $recommended = isset($_POST['recommended']) && $_POST['recommended'] === 'true' ? 1 : 0;
        
        $imagePath = "";
        
        // Handle Image Upload
        if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../../image_hotel/';
            if (!file_exists($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }
            
            $fileExtension = pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION);
            $fileName = $id . '_' . time() . '.' . $fileExtension;
            $destination = $uploadDir . $fileName;
            
            if (move_uploaded_file($_FILES['image']['tmp_name'], $destination)) {
                $imagePath = 'image_hotel/' . $fileName;
            } else {
                throw new Exception("Erreur lors de l'upload de l'image.");
            }
        }
        
        if ($isUpdate) {
            if ($imagePath !== "") {
                $stmt = $db->prepare("UPDATE hotels SET name=?, category=?, stars=?, description=?, priceFCFA=?, priceUSD=?, website=?, image=?, recommended=? WHERE id=?");
                $stmt->execute([$name, $category, $stars, $description, $priceFCFA, $priceUSD, $website, $imagePath, $recommended, $id]);
            } else {
                $stmt = $db->prepare("UPDATE hotels SET name=?, category=?, stars=?, description=?, priceFCFA=?, priceUSD=?, website=?, recommended=? WHERE id=?");
                $stmt->execute([$name, $category, $stars, $description, $priceFCFA, $priceUSD, $website, $recommended, $id]);
            }
            echo json_encode(["success" => true, "message" => "Hôtel mis à jour avec succès!"]);
        } else {
            // Generate a unique ID if it exists
            $check = $db->prepare("SELECT COUNT(*) FROM hotels WHERE id=?");
            $check->execute([$id]);
            if ($check->fetchColumn() > 0) {
                $id = $id . '-' . time();
            }

            $stmt = $db->prepare("INSERT INTO hotels (id, name, category, stars, description, priceFCFA, priceUSD, website, image, recommended) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$id, $name, $category, $stars, $description, $priceFCFA, $priceUSD, $website, $imagePath, $recommended]);
            echo json_encode(["success" => true, "message" => "Hôtel ajouté avec succès!"]);
        }
    }
    elseif ($method === 'DELETE') {
        $data = json_decode(file_get_contents("php://input"));
        if (!empty($data->id)) {
            $stmt = $db->prepare("DELETE FROM hotels WHERE id=?");
            $stmt->execute([$data->id]);
            echo json_encode(["success" => true, "message" => "Hôtel supprimé avec succès!"]);
        } else {
            throw new Exception("ID manquant pour la suppression.");
        }
    }
    else {
        http_response_code(405);
        echo json_encode(["success" => false, "message" => "Méthode non autorisée"]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
?>
