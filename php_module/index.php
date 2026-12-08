<?php
/**
 * PHP Companion Module — Read & List Records (index.php)
 * Demonstrates PDO SELECT queries, PHP Sessions, and flash notifications.
 */

require_once __DIR__ . '/db.php';

$search = trim($_GET['search'] ?? '');

if ($search !== '') {
    $stmt = $pdo->prepare(
        'SELECT id, project_title, owner_name, status, notes, created_at, updated_at
         FROM project_notes
         WHERE project_title LIKE :q1 OR owner_name LIKE :q2 OR notes LIKE :q3
         ORDER BY created_at DESC'
    );
    $like = '%' . $search . '%';
    $stmt->execute([':q1' => $like, ':q2' => $like, ':q3' => $like]);
} else {
    $stmt = $pdo->query(
        'SELECT id, project_title, owner_name, status, notes, created_at, updated_at
         FROM project_notes
         ORDER BY created_at DESC'
    );
}

$records = $stmt->fetchAll();
$flash = getFlash();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PHP PDO Companion Module — Project Notes</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; padding: 28px 18px;
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
      background: #f4f7fb; color: #0f172a; font-size: 14px;
    }
    .container { max-width: 1020px; margin: 0 auto; }
    .header {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 12px;
      padding: 20px 24px; margin-bottom: 20px;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
    }
    .header h1 { margin: 0 0 4px; font-size: 20px; }
    .header p { margin: 0; color: #64748b; font-size: 13px; }
    .session-bar {
      background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af;
      border-radius: 10px; padding: 10px 16px; margin-bottom: 18px;
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; font-size: 13px;
    }
    .flash {
      padding: 12px 16px; border-radius: 10px; margin-bottom: 18px; font-weight: 600;
    }
    .flash.success { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; }
    .flash.error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
    .card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;
    }
    .toolbar {
      padding: 16px 20px; border-bottom: 1px solid #e2e8f0;
      display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;
    }
    .search-form { display: flex; gap: 8px; flex: 1; max-width: 420px; }
    input[type="text"] {
      flex: 1; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px;
    }
    .btn {
      display: inline-block; padding: 8px 14px; border-radius: 8px;
      font-weight: 600; text-decoration: none; border: 1px solid transparent; cursor: pointer; font-size: 13px;
    }
    .btn-primary { background: #2563eb; color: #fff; }
    .btn-primary:hover { background: #1d4ed8; }
    .btn-secondary { background: #fff; color: #0f172a; border-color: #cbd5e1; }
    .btn-danger { background: #ef4444; color: #fff; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { background: #f8fafc; color: #64748b; font-size: 11.5px; text-transform: uppercase; padding: 12px 16px; border-bottom: 1px solid #e2e8f0; }
    td { padding: 13px 16px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
    .badge { padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .badge-plan { background: #eef2ff; color: #3730a3; }
    .badge-prog { background: #eff6ff; color: #1d4ed8; }
    .badge-done { background: #ecfdf5; color: #065f46; }
    .actions { display: flex; gap: 8px; justify-content: flex-end; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1>PHP + PDO Companion Module</h1>
        <p>Standalone academic CRUD module using Apache, PHP, PDO Prepared Statements &amp; PHP Sessions</p>
      </div>
      <a href="create.php" class="btn btn-primary">+ New Project Note</a>
    </div>

    <div class="session-bar">
      <div><strong>PHP Session ID:</strong> <code><?= e(session_id()) ?></code></div>
      <div>
        <strong>Session Actions:</strong> <?= (int)($_SESSION['action_count'] ?? 0) ?>
        <?php if (!empty($_SESSION['last_action'])): ?>
          &bull; <strong>Last:</strong> <?= e($_SESSION['last_action']) ?>
        <?php endif; ?>
      </div>
    </div>

    <?php if ($flash): ?>
      <div class="flash <?= e($flash['type']) ?>"><?= e($flash['message']) ?></div>
    <?php endif; ?>

    <div class="card">
      <div class="toolbar">
        <form method="GET" action="index.php" class="search-form">
          <input type="text" name="search" value="<?= e($search) ?>" placeholder="Search by project title, owner, or notes..." />
          <button type="submit" class="btn btn-secondary">Search</button>
          <?php if ($search !== ''): ?>
            <a href="index.php" class="btn btn-secondary">Reset</a>
          <?php endif; ?>
        </form>
        <span style="color:#64748b;font-weight:600;"><?= count($records) ?> record(s)</span>
      </div>

      <div style="overflow-x:auto;">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Project Title</th>
              <th>Owner</th>
              <th>Status</th>
              <th>Notes</th>
              <th>Updated</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            <?php if (empty($records)): ?>
              <tr>
                <td colspan="7" style="text-align:center;padding:32px;color:#64748b;">
                  No project notes found. Click <strong>+ New Project Note</strong> to add one.
                </td>
              </tr>
            <?php else: ?>
              <?php foreach ($records as $row): ?>
                <?php
                  $badgeClass = $row['status'] === 'Completed'
                    ? 'badge-done'
                    : ($row['status'] === 'In Progress' ? 'badge-prog' : 'badge-plan');
                ?>
                <tr>
                  <td>#<?= (int)$row['id'] ?></td>
                  <td><strong><?= e($row['project_title']) ?></strong></td>
                  <td><?= e($row['owner_name']) ?></td>
                  <td><span class="badge <?= $badgeClass ?>"><?= e($row['status']) ?></span></td>
                  <td style="max-width:260px;color:#475569;"><?= e($row['notes']) ?></td>
                  <td style="white-space:nowrap;color:#64748b;font-size:12.5px;"><?= e($row['updated_at']) ?></td>
                  <td>
                    <div class="actions">
                      <a href="edit.php?id=<?= (int)$row['id'] ?>" class="btn btn-secondary">Edit</a>
                      <form method="POST" action="delete.php" onsubmit="return confirm('Delete this record?');" style="margin:0;">
                        <input type="hidden" name="id" value="<?= (int)$row['id'] ?>" />
                        <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_token']) ?>" />
                        <button type="submit" class="btn btn-danger">Delete</button>
                      </form>
                    </div>
                  </td>
                </tr>
              <?php endforeach; ?>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</body>
</html>
