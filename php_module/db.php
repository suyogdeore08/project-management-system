<?php
/**
 * Database Connection & PHP Session Helper for the PHP Companion Module.
 *
 * Uses PHP Data Objects (PDO) with prepared statements and MySQL/MariaDB
 * under Apache (e.g., XAMPP). Kept completely separate from the main
 * Django + MongoDB application.
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Initialize session tracking variables for demonstration
if (!isset($_SESSION['action_count'])) {
    $_SESSION['action_count'] = 0;
}
if (!isset($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

// Load credentials from environment variables with standard local XAMPP defaults
$dbHost = getenv('PHP_DB_HOST') ?: '127.0.0.1';
$dbPort = getenv('PHP_DB_PORT') ?: '3306';
$dbName = getenv('PHP_DB_NAME') ?: 'pms_php_module';
$dbUser = getenv('PHP_DB_USER') ?: 'root';
$dbPass = getenv('PHP_DB_PASS') !== false ? getenv('PHP_DB_PASS') : '';

$dsn = "mysql:host={$dbHost};port={$dbPort};dbname={$dbName};charset=utf8mb4";

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

try {
    $pdo = new PDO($dsn, $dbUser, $dbPass, $options);
} catch (PDOException $e) {
    http_response_code(500);
    die(
        '<h2>Database Connection Error</h2>' .
        '<p>Could not connect to MySQL/MariaDB via PDO. Verify Apache &amp; MySQL are running and that database <code>' .
        htmlspecialchars($dbName, ENT_QUOTES, 'UTF-8') .
        '</code> exists (see <code>php_module/schema.sql</code>).</p>'
    );
}

/**
 * Store a one-time flash message in the PHP session.
 */
function setFlash(string $type, string $message): void
{
    $_SESSION['flash'] = [
        'type'    => $type,
        'message' => $message,
    ];
}

/**
 * Retrieve and clear the flash message from the PHP session.
 */
function getFlash(): ?array
{
    if (!isset($_SESSION['flash'])) {
        return null;
    }
    $flash = $_SESSION['flash'];
    unset($_SESSION['flash']);
    return $flash;
}

/**
 * Record an action in the user's PHP session for session-state demonstration.
 */
function recordSessionAction(string $description): void
{
    $_SESSION['action_count'] = ($_SESSION['action_count'] ?? 0) + 1;
    $_SESSION['last_action'] = $description;
}

/**
 * Escape output safely for HTML rendering.
 */
function e(?string $value): string
{
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}
