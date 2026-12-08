/**
 * Reports & Statistics controller — loads /api/reports/ and renders
 * summary metrics, distribution charts, and per-project progress bars.
 */

async function loadReports() {
  try {
    const data = await api.getReports();
    const s = data.summary || {};

    document.getElementById("repTotalProjects").textContent = s.total_projects ?? 0;
    document.getElementById("repCompletedProjects").textContent = s.completed_projects ?? 0;
    document.getElementById("repActiveProjects").textContent = s.active_projects ?? 0;
    document.getElementById("repOverallProgress").textContent = `${s.overall_progress ?? 0}%`;

    document.getElementById("repTotalTasks").textContent = s.total_tasks ?? 0;
    document.getElementById("repCompletedTasks").textContent = s.completed_tasks ?? 0;
    document.getElementById("repPendingTasks").textContent =
      (s.pending_tasks ?? 0) + (s.in_progress_tasks ?? 0);
    document.getElementById("repOverdueTasks").textContent = s.overdue_tasks ?? 0;

    // 1. Tasks by Priority
    const byPriority = data.tasks_by_priority || {};
    renderBarChart("reportPriorityChart", [
      { label: "High", value: byPriority["High"] || 0, color: "#ef4444" },
      { label: "Medium", value: byPriority["Medium"] || 0, color: "#f59e0b" },
      { label: "Low", value: byPriority["Low"] || 0, color: "#10b981" },
    ]);

    // 2. Tasks by Status
    const byTaskStatus = data.tasks_by_status || {};
    renderDonutChart("reportTaskStatusChart", [
      { label: "To Do", value: byTaskStatus["To Do"] || 0, color: "#64748b" },
      { label: "In Progress", value: byTaskStatus["In Progress"] || 0, color: "#2563eb" },
      { label: "Completed", value: byTaskStatus["Completed"] || 0, color: "#10b981" },
    ]);

    // 3. Projects by Status
    const byProjStatus = data.projects_by_status || {};
    renderDonutChart("reportProjectStatusChart", [
      { label: "Planning", value: byProjStatus["Planning"] || 0, color: "#6366f1" },
      { label: "In Progress", value: byProjStatus["In Progress"] || 0, color: "#2563eb" },
      { label: "On Hold", value: byProjStatus["On Hold"] || 0, color: "#f59e0b" },
      { label: "Completed", value: byProjStatus["Completed"] || 0, color: "#10b981" },
    ]);

    renderProjectProgressTable(data.project_progress || []);
  } catch (err) {
    showToast(err.message, "error", "Failed to load reports");
    document.getElementById("reportProgressTableContainer").innerHTML =
      `<div class="empty-state"><h4>Error loading reports</h4><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function renderProjectProgressTable(rows) {
  const container = document.getElementById("reportProgressTableContainer");
  if (rows.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h4>No project statistics yet</h4>
        <p>Create projects and tasks to view completion reports.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Project Name</th>
          <th>Status</th>
          <th>Tasks Completed</th>
          <th>Due Date</th>
          <th>Progress</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (r) => `
          <tr>
            <td><strong>${escapeHtml(r.name)}</strong></td>
            <td>${renderProjectStatusBadge(r.status)}</td>
            <td><span class="badge badge-gray">${r.completed_tasks} / ${r.total_tasks}</span></td>
            <td style="white-space:nowrap;">${formatDate(r.due_date)}</td>
            <td>${renderProgressBar(r.progress)}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  loadReports();
  document.getElementById("refreshReportsBtn").addEventListener("click", () => {
    loadReports();
    showToast("Reports refreshed.", "info");
  });
});
