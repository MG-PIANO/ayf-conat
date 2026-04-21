<?php

class Database {
    private $host;
    private $db_name;
    private $username;
    private $password;
    public $conn;

    public function __construct() {
        // Détection de l'environnement (Local vs En ligne)
        // Vous pouvez définir ces variables dans votre panel d'hébergement ou un fichier .htaccess
        $this->host = getenv('DB_HOST') ?: "localhost";
        $this->db_name = getenv('DB_NAME') ?: "conat_ayf";
        $this->username = getenv('DB_USER') ?: "root";
        $this->password = getenv('DB_PASS') ?: "admin1234";
    }

    public function getConnection() {
        $this->conn = null;

        try {
            $this->conn = new PDO(
                "mysql:host=" . $this->host . ";dbname=" . $this->db_name,
                $this->username,
                $this->password,
                array(PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8")
            );
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        } catch(PDOException $exception) {
            // Return JSON error and die to avoid 500 error if called directly
            if (php_sapi_name() !== "cli" && !headers_sent()) {
                header('Content-Type: application/json');
                http_response_code(200); // Send 200 but with success: false to handle in frontend
                echo json_encode([
                    "success" => false,
                    "message" => "Erreur de base de données : " . $exception->getMessage(),
                    "debug_info" => "Vérifiez vos identifiants dans api/config/database.php"
                ]);
                exit;
            }
        }

        return $this->conn;
    }
}
?>