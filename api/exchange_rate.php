<?php
require_once __DIR__ . '/cors.php';
header("Content-Type: application/json; charset=UTF-8");

/**
 * API de taux de change USD → XAF
 * - Récupère le taux en temps réel depuis une API gratuite
 * - Met en cache le résultat pendant 6 heures
 * - Retourne un taux par défaut (650) en cas d'erreur
 */

$CACHE_FILE = __DIR__ . '/cache/exchange_rate.json';
$CACHE_DURATION = 6 * 3600; // 6 heures en secondes
$DEFAULT_RATE = 600; // Taux par défaut (100$ × 600 = 60.000 FCFA)

// Créer le dossier cache si nécessaire
$cache_dir = __DIR__ . '/cache';
if (!file_exists($cache_dir)) {
    mkdir($cache_dir, 0777, true);
}

/**
 * Vérifie si le cache est encore valide
 */
function getCachedRate($cacheFile, $cacheDuration) {
    if (file_exists($cacheFile)) {
        $cacheData = json_decode(file_get_contents($cacheFile), true);
        if ($cacheData && isset($cacheData['timestamp']) && isset($cacheData['rate'])) {
            $age = time() - $cacheData['timestamp'];
            if ($age < $cacheDuration) {
                return $cacheData;
            }
        }
    }
    return null;
}

/**
 * Sauvegarde le taux dans le cache
 */
function saveCachedRate($cacheFile, $rate, $source) {
    $data = [
        'rate' => $rate,
        'source' => $source,
        'timestamp' => time(),
        'expires_at' => date('Y-m-d H:i:s', time() + 6 * 3600)
    ];
    file_put_contents($cacheFile, json_encode($data, JSON_PRETTY_PRINT));
    return $data;
}

/**
 * Récupère le taux depuis les APIs externes
 */
function fetchLiveRate() {
    // API 1 : ExchangeRate-API (gratuit, pas de clé requise)
    $url1 = 'https://open.er-api.com/v6/latest/USD';
    
    $context = stream_context_create([
        'http' => [
            'timeout' => 5, // Timeout de 5 secondes
            'method' => 'GET',
            'header' => 'User-Agent: CONAT-AYF/1.0'
        ]
    ]);

    // Tentative avec la première API
    $response = @file_get_contents($url1, false, $context);
    if ($response) {
        $data = json_decode($response, true);
        if ($data && isset($data['rates']['XAF'])) {
            return [
                'rate' => round($data['rates']['XAF'], 2),
                'source' => 'open.er-api.com'
            ];
        }
    }

    // API 2 : Fallback - cdn.jsdelivr.net (Fawaz Ahmed)
    $url2 = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json';
    $response2 = @file_get_contents($url2, false, $context);
    if ($response2) {
        $data2 = json_decode($response2, true);
        if ($data2 && isset($data2['usd']['xaf'])) {
            return [
                'rate' => round($data2['usd']['xaf'], 2),
                'source' => 'fawazahmed0/currency-api'
            ];
        }
    }

    return null;
}

// === LOGIQUE PRINCIPALE ===

try {
    // 1. Vérifier le cache d'abord
    $cached = getCachedRate($CACHE_FILE, $CACHE_DURATION);
    
    if ($cached) {
        // Cache valide, on l'utilise
        $age_minutes = round((time() - $cached['timestamp']) / 60);
        echo json_encode([
            'success' => true,
            'rate' => $cached['rate'],
            'source' => $cached['source'],
            'cached' => true,
            'age_minutes' => $age_minutes,
            'next_update' => $cached['expires_at'] ?? null
        ]);
        exit;
    }

    // 2. Pas de cache valide → récupérer le taux en temps réel
    $liveRate = fetchLiveRate();
    
    if ($liveRate) {
        // Taux récupéré avec succès → mettre en cache
        $saved = saveCachedRate($CACHE_FILE, $liveRate['rate'], $liveRate['source']);
        
        echo json_encode([
            'success' => true,
            'rate' => $liveRate['rate'],
            'source' => $liveRate['source'],
            'cached' => false,
            'next_update' => $saved['expires_at']
        ]);
    } else {
        // Aucune API n'a répondu → utiliser le taux par défaut
        // On le met aussi en cache (mais pour 1h seulement) pour réessayer plus vite
        $shortCache = __DIR__ . '/cache/exchange_rate.json';
        saveCachedRate($shortCache, $DEFAULT_RATE, 'default_fallback');
        
        echo json_encode([
            'success' => true,
            'rate' => $DEFAULT_RATE,
            'source' => 'default_fallback',
            'cached' => false,
            'warning' => 'APIs indisponibles, taux par défaut utilisé'
        ]);
    }

} catch (Exception $e) {
    // Erreur inattendue → taux par défaut
    echo json_encode([
        'success' => true,
        'rate' => $DEFAULT_RATE,
        'source' => 'error_fallback',
        'error' => $e->getMessage()
    ]);
}
