<?php
// cors.php
// Centralized CORS handling for all API endpoints.
// Allows requests from any origin or the origin supplied by the client
// and handles OPTIONS preflight automatically.

if (isset($_SERVER['HTTP_ORIGIN'])) {
    // You can replace this with a whitelist check in production
    header('Access-Control-Allow-Origin: ' . $_SERVER['HTTP_ORIGIN']);
} else {
    header('Access-Control-Allow-Origin: *');
}

// Common methods used by the API. Additional methods can be added as needed.
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Preflight responses should end here
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}
