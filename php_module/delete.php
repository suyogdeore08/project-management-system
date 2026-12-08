<?php
/**
 * PHP Companion Module — Delete Record (delete.php)
 * Demonstrates CSRF-protected POST deletion via PDO DELETE and session flash.
 */

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    setFlash('error', 'Invalid request method.');
    header('Location: index.php');
    exit;
}

$token = $_POST['csrf_token'] ?? '';
if (!hash_equals($_SESSION['csrf_token'], $token)) {
    setFlash('error', 'Invalid session token.');
    header('Location: index.php');
    exit;
}

$id = filter_input(INPUT_POST, 'id', FILTER_VALIDATE_INT);
if (!$id) {
    setFlash('error', 'Invalid record ID.');
    header('Location: index.php');
    exit;
}

$stmt = $pdo->prepare('DELETE FROM project_notes WHERE id = :id');
$stmt->execute([':id' => $id]);

if ($stmt->rowCount() > 0) {
    recordSessionAction("Deleted note #{$id}");
    setFlash('success', "Project note #{$id} deleted successfully.");
} else {
    setFlash('error', 'Record not found or already deleted.');
}

header('Location: index.php');
exit;
