<?php
// test_get_file.php
$base_dir = __DIR__ . '/uploads/';
$dirs = ['proofs/', 'qrcodes/', 'badges/', ''];

echo "Checking directories existence:\n";
foreach ($dirs as $dir) {
    if (file_exists($base_dir . $dir)) {
        echo "[OK] " . $base_dir . $dir . "\n";
        $files = scandir($base_dir . $dir);
        echo "   Files: " . implode(', ', array_diff($files, ['.', '..'])) . "\n";
    } else {
        echo "[MISSING] " . $base_dir . $dir . "\n";
    }
}
?>
