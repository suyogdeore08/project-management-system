<?php
/**
 * PHP Companion Module — Update Record (edit.php)
 * Demonstrates PDO SELECT by ID, POST validation, and PDO UPDATE.
 */

require_once __DIR__ . '/db.php';

$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
if (!$id) {
    $id = filter_input(INPUT_POST, 'id', FILTER_VALIDATE_INT);
}

if (!$id) {
    setFlash('error', 'Invalid record ID.');
    header('Location: index.php');
    exit;
}

$stmt = $pdo->prepare('SELECT * FROM project_notes WHERE id = :id');
$stmt->execute([':id' => $id]);
$record = $stmt->fetch();

if (!$record) {
    setFlash('error', 'Project note not found.');
    header('Location: index.php');
    exit;
}

$errors = [];
$projectTitle = $record['project_title'];
$ownerName    = $record['owner_name'];
$status       = $record['status'];
$notes        = $record['notes'];

$allowedStatuses = ['Planning', 'In Progress', 'Completed'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $token = $_POST['csrf_token'] ?? '';
    if (!hash_equals($_SESSION['csrf_token'], $token)) {
        $errors[] = 'Invalid session token. Please refresh and try again.';
    }

    $projectTitle = trim($_POST['project_title'] ?? '');
    $ownerName    = trim($_POST['owner_name'] ?? '');
    $status       = $_POST['status'] ?? 'Planning';
    $notes        = trim($_POST['notes'] ?? '');

    if ($projectTitle === '') {
        $errors[] = 'Project title is required.';
    }
    if ($ownerName === '') {
        $errors[] = 'Owner name is required.';
    }
    if (!in_array($status, $allowedStatuses, true)) {
        $errors[] = 'Invalid status selected.';
    }

    if (empty($errors)) {
        $updateStmt = $pdo->prepare(
            'UPDATE project_notes
             SET project_title = :title, owner_name = :owner, status = :status, notes = :notes
             WHERE id = :id'
        );
        $updateStmt->execute([
            ':title'  => $projectTitle,
            ':owner'  => $ownerName,
            ':status' => $status,
            ':notes'  => $notes,
            ':id'     => $id,
        ]);

        recordSessionAction("Updated note #{$id} (\"{$projectTitle}\")");
        setFlash('success', "Project note \"{$projectTitle}\" updated successfully.");
        header('Location: index.php');
        exit;
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Edit Project Note — PHP Companion Module</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; padding: 28px 18px;
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
      background: #f4f7fb; color: #0f172a; font-size: 14px;
    }
    .card {
      max-width: 580px; margin: 0 auto; background: #fff;
      border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;
    }
    h1 { margin: 0 0 6px; font-size: 20px; }
    p.sub { margin: 0 0 20px; color: #64748b; font-size: 13px; }
    .error-box {
      background: #fef2f2; border: 1px solid #fecaca; color: #991b1b;
      padding: 12px 14px; border-radius: 8px; margin-bottom: 16px;
    }
    .form-group { margin-bottom: 16px; }
    label { display: block; font-weight: 600; margin-bottom: 6px; }
    input[type="text"], select, textarea {
      width: 100%; padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-family: inherit;
    }
    .actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 18px; }
    .btn {
      padding: 9px 16px; border-radius: 8px; font-weight: 600;
      text-decoration: none; border: 1px solid transparent; cursor: pointer;
    }
    .btn-primary { background: #2563eb; color: #fff; }
    .btn-secondary { background: #fff; color: #0f172a; border-color: #cbd5e1; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Edit Project Note #<?= (int)$id ?></h1>
    <p class="sub">Modify record details and save changes via PDO UPDATE.</p>

    <?php if (!empty($errors)): ?>
      <div class="error-box">
        <?php foreach ($errors as $err): ?>
          <div>&bull; <?= e($err) ?></div>
        <?php endforeach; ?>
      </div>
    <?php endif; ?>

    <form method="POST" action="edit.php?id=<?= (int)$id ?>">
      <input type="hidden" name="id" value="<?= (int)$id ?>" />
      <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>" />

      <div class="form-group">
        <label for="project_title">Project Title *</label>
        <input id="project_title" type="text" name="project_title" value="<?= e($projectTitle) ?>" required maxlength="180" />
      </div>

      <div class="form-group">
        <label for="owner_name">Owner Name *</label>
        <input id="owner_name" type="text" name="owner_name" value="<?= e($ownerName) ?>" required maxlength="120" />
      </div>

      <div class="form-group">
        <label for="status">Status *</label>
        <select id="status" name="status" required>
          <?php foreach ($allowedStatuses as $opt): ?>
            <option value="<?= e($opt) ?>" <?= $status === $opt ? 'selected' : '' ?>><?= e($opt) ?></option>
          <?php endforeach; ?>
        </select>
      </div>

      <div class="form-group">
        <label for="notes">Notes</label>
        <textarea id="notes" name="notes" rows="4"><?= e($notes) ?></textarea>
      </div>

      <div class="actions">
        <a href="index.php" class="btn btn-secondary">Cancel</a>
        <button type="submit" class="btn btn-primary">Update Record</button>
      </div>
    </form>
  </div>
</body>
</html>
