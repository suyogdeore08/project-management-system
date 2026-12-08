/**
 * Dashboard controller — fetches live stats, charts, recent projects,
 * upcoming deadlines, and activity logs from /api/dashboard/.
 */

async function loadDashboard() {
  try {
    const data = await api.getDashboard();
    const stats = data.stats || {};

    document.getElementById("statTotalProjects").textContent = stats.total_projects ?? 0;
    document.getElementById("statTotalTasks").textContent = stats.total_tasks ?? 0;
    document.getElementById("statTotalMembers").textContent = stats.total_members ?? 0;
    document.getElementById("statOverallProgress").textContent = `${stats.overall_progress ?? 0}%`;
    document.getElementById("statCompletedTasks").textContent = stats.completed_tasks ?? 0;
    document.getElementById("statPendingTasks").textContent = stats.pending_tasks ?? 0;
    document.getElementById("statInProgressTasks").textContent = stats.in_progress_tasks ?? 0;
    document.getElementById("statOverdueTasks").textContent = stats.overdue_tasks ?? 0;

    // Project Status Donut Chart
    const pStatus = data.project_status_breakdown || {};
    renderDonutChart("projectStatusChart", [
      { label: "Planning", value: pStatus["Planning"] || 0, color: "#6366f1" },
      { label: "In Progress", value: pStatus["In Progress"] || 0, color: "#2563eb" },
      { label: "On Hold", value: pStatus["On Hold"] || 0, color: "#f59e0b" },
      { label: "Completed", value: pStatus["Completed"] || 0, color: "#10b981" },
    ]);

    // Task Priority Bar Chart
    const tPriority = data.task_priority_breakdown || {};
    renderBarChart("taskPriorityChart", [
      { label: "High Priority", value: tPriority["High"] || 0, color: "#ef4444" },
      { label: "Medium Priority", value: tPriority["Medium"] || 0, color: "#f59e0b" },
      { label: "Low Priority", value: tPriority["Low"] || 0, color: "#10b981" },
    ]);

    renderRecentProjects(data.recent_projects || []);
    renderUpcomingDeadlines(data.upcoming_deadlines || []);
    renderRecentActivities(data.recent_activities || []);
  } catch (err) {
    showToast(err.message, "error", "Failed to load dashboard");
    const errHtml = `<div class="empty-state"><h4>Could not load data</h4><p>${escapeHtml(err.message)}</p></div>`;
    document.getElementById("recentProjectsContainer").innerHTML = errHtml;
    document.getElementById("upcomingDeadlinesContainer").innerHTML = errHtml;
    document.getElementById("recentActivitiesContainer").innerHTML = errHtml;
  }
}

function renderRecentProjects(projects) {
  const container = document.getElementById("recentProjectsContainer");
  if (projects.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h4>No projects yet</h4>
        <p>Create your first project to start tracking tasks and progress.</p>
        <a href="projects.html" class="btn btn-primary btn-sm">Go to Projects</a>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Project</th>
          <th>Status</th>
          <th>Progress</th>
          <th>Due Date</th>
        </tr>
      </thead>
      <tbody>
        ${projects
          .map(
            (p) => `
          <tr>
            <td>
              <strong>${escapeHtml(p.name)}</strong>
              <div style="font-size:12px;color:var(--text-muted);">${p.completed_task_count}/${p.task_count} tasks done</div>
            </td>
            <td>${renderProjectStatusBadge(p.status)}</td>
            <td>${renderProgressBar(p.progress)}</td>
            <td style="white-space:nowrap;">${formatDate(p.due_date)}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function renderUpcomingDeadlines(tasks) {
  const container = document.getElementById("upcomingDeadlinesContainer");
  if (tasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h4>All caught up!</h4>
        <p>No pending or upcoming task deadlines found.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Task</th>
          <th>Priority</th>
          <th>Due Date</th>
        </tr>
      </thead>
      <tbody>
        ${tasks
          .map(
            (t) => `
          <tr class="${t.is_overdue ? "row-overdue" : ""}">
            <td>
              <strong>${escapeHtml(t.title)}</strong>
              <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(t.project_name || "No Project")} &bull; ${escapeHtml(t.assigned_member_name || "Unassigned")}</div>
            </td>
            <td>${renderPriorityBadge(t.priority)}</td>
            <td style="white-space:nowrap;">
              <div>${formatDate(t.due_date)}</div>
              ${t.is_overdue ? '<span class="badge badge-red" style="margin-top:4px;">Overdue</span>' : ""}
            </td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function renderRecentActivities(activities) {
  const container = document.getElementById("recentActivitiesContainer");
  if (activities.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h4>No recent activity</h4>
        <p>Actions like creating projects, completing tasks, and adding members will appear here.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="activity-list">
      ${activities
        .map((a) => {
          const dotClass =
            a.entity_type === "task"
              ? "task"
              : a.entity_type === "member"
              ? "member"
              : "";
          return `
            <div class="activity-item">
              <div class="activity-dot ${dotClass}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              </div>
              <div class="activity-content">
                <strong>${escapeHtml(a.action)}</strong>
                <p>${escapeHtml(a.description)}</p>
                <span class="activity-time">${formatDateTime(a.created_at)}</span>
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  loadDashboard();
  const refreshBtn = document.getElementById("refreshDashboardBtn");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      loadDashboard();
      showToast("Dashboard refreshed with latest MongoDB data.", "info");
    });
  }
});
