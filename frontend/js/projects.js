/**
 * Project Management controller — CRUD, search, status filter,
 * progress bars, and project details with associated tasks.
 */

let allProjects = [];
let searchDebounceTimer = null;

async function fetchAndRenderProjects() {
  const container = document.getElementById("projectsTableContainer");
  const search = document.getElementById("projectSearchInput").value.trim();
  const status = document.getElementById("projectStatusFilter").value;

  container.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading projects...</div>`;

  try {
    allProjects = await api.getProjects({ search, status });
    document.getElementById("projectCountLabel").textContent = `${allProjects.length} project${
      allProjects.length === 1 ? "" : "s"
    }`;

    if (allProjects.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>No projects found</h4>
          <p>Try adjusting your search/filter or create a new project.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="openCreateProjectModal()">New Project</button>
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
            <th>Timeline</th>
            <th>Tasks</th>
            <th>Progress</th>
            <th style="text-align:right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${allProjects
            .map(
              (p) => `
            <tr>
              <td>
                <strong>${escapeHtml(p.name)}</strong>
                <div style="font-size:12px;color:var(--text-muted);max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                  ${escapeHtml(p.description || "No description provided")}
                </div>
              </td>
              <td>${renderProjectStatusBadge(p.status)}</td>
              <td style="white-space:nowrap;font-size:12.5px;">
                <div>Start: ${formatDate(p.start_date)}</div>
                <div style="color:var(--text-muted);">Due: ${formatDate(p.due_date)}</div>
              </td>
              <td>
                <span class="badge badge-gray">${p.completed_task_count} / ${p.task_count}</span>
              </td>
              <td>${renderProgressBar(p.progress)}</td>
              <td style="text-align:right;white-space:nowrap;">
                <button class="btn-icon" title="View Project Details" onclick="viewProjectDetails('${escapeHtml(p.id)}')">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
                <button class="btn-icon" title="Edit Project" onclick="openEditProjectModal('${escapeHtml(p.id)}')">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn-icon danger" title="Delete Project" onclick="requestDeleteProject('${escapeHtml(p.id)}')">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                </button>
              </td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    `;
  } catch (err) {
    showToast(err.message, "error", "Failed to load projects");
    container.innerHTML = `<div class="empty-state"><h4>Error loading projects</h4><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function openCreateProjectModal() {
  document.getElementById("projectForm").reset();
  document.getElementById("projectIdInput").value = "";
  document.getElementById("projectModalTitle").textContent = "New Project";
  document.getElementById("saveProjectBtn").textContent = "Create Project";

  const today = new Date().toISOString().slice(0, 10);
  document.getElementById("projectStartInput").value = today;
  openModal("projectModal");
}

function openEditProjectModal(projectId) {
  const project = allProjects.find((p) => p.id === projectId);
  if (!project) return;

  document.getElementById("projectIdInput").value = project.id;
  document.getElementById("projectNameInput").value = project.name;
  document.getElementById("projectDescInput").value = project.description || "";
  document.getElementById("projectStartInput").value = project.start_date;
  document.getElementById("projectDueInput").value = project.due_date;
  document.getElementById("projectStatusInput").value = project.status;

  document.getElementById("projectModalTitle").textContent = "Edit Project";
  document.getElementById("saveProjectBtn").textContent = "Update Project";
  openModal("projectModal");
}

async function handleProjectFormSubmit(event) {
  event.preventDefault();

  const id = document.getElementById("projectIdInput").value.trim();
  const payload = {
    name: document.getElementById("projectNameInput").value.trim(),
    description: document.getElementById("projectDescInput").value.trim(),
    start_date: document.getElementById("projectStartInput").value,
    due_date: document.getElementById("projectDueInput").value,
    status: document.getElementById("projectStatusInput").value,
  };

  if (!payload.name) {
    showToast("Project name is required.", "error");
    return;
  }
  if (payload.due_date < payload.start_date) {
    showToast("Due date cannot be earlier than start date.", "error");
    return;
  }

  const saveBtn = document.getElementById("saveProjectBtn");
  saveBtn.disabled = true;

  try {
    if (id) {
      await api.updateProject(id, payload);
      showToast(`Project "${payload.name}" updated successfully.`);
    } else {
      await api.createProject(payload);
      showToast(`Project "${payload.name}" created successfully.`);
    }
    closeModal("projectModal");
    await fetchAndRenderProjects();
  } catch (err) {
    showToast(err.message, "error", "Could not save project");
  } finally {
    saveBtn.disabled = false;
  }
}

async function viewProjectDetails(projectId) {
  const body = document.getElementById("projectDetailBody");
  const tasksLink = document.getElementById("projectAddTaskLink");
  tasksLink.href = `tasks.html?project_id=${encodeURIComponent(projectId)}`;

  body.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading project details...</div>`;
  openModal("projectDetailModal");

  try {
    const project = await api.getProject(projectId);
    document.getElementById("projectDetailTitle").textContent = project.name;
    const tasks = project.tasks || [];

    body.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px;margin-bottom:18px;padding:14px;background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:var(--radius-sm);">
        <div>
          <div style="font-size:11px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Status</div>
          <div style="margin-top:4px;">${renderProjectStatusBadge(project.status)}</div>
        </div>
        <div>
          <div style="font-size:11px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Timeline</div>
          <div style="margin-top:4px;font-weight:600;">${formatDate(project.start_date)} &rarr; ${formatDate(project.due_date)}</div>
        </div>
        <div>
          <div style="font-size:11px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Created</div>
          <div style="margin-top:4px;font-weight:600;">${formatDateTime(project.created_at)}</div>
        </div>
        <div>
          <div style="font-size:11px;color:var(--text-muted);font-weight:600;text-transform:uppercase;">Project ID</div>
          <div style="margin-top:4px;font-family:monospace;font-size:12px;">${escapeHtml(project.id)}</div>
        </div>
      </div>

      <div style="margin-bottom:18px;">
        <div style="font-size:12px;font-weight:600;color:var(--text-muted);margin-bottom:6px;">DESCRIPTION</div>
        <p style="margin:0;color:var(--text-secondary);">${escapeHtml(project.description || "No description provided.")}</p>
      </div>

      <div style="margin-bottom:20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span style="font-size:12px;font-weight:600;color:var(--text-muted);">AUTOMATIC PROGRESS (${project.completed_task_count} of ${project.task_count} tasks completed)</span>
        </div>
        ${renderProgressBar(project.progress)}
      </div>

      <div>
        <h4 style="margin:0 0 10px;font-size:14px;">Associated Tasks (${tasks.length})</h4>
        ${
          tasks.length === 0
            ? `<div class="empty-state" style="padding:20px;border:1px dashed var(--border-color);border-radius:var(--radius-sm);"><p style="margin:0;">No tasks assigned to this project yet.</p></div>`
            : `
            <div class="table-responsive" style="border:1px solid var(--border-color);border-radius:var(--radius-sm);">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Assignee</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  ${tasks
                    .map(
                      (t) => `
                    <tr class="${t.is_overdue ? "row-overdue" : ""}">
                      <td><strong>${escapeHtml(t.title)}</strong></td>
                      <td>${escapeHtml(t.assigned_member_name || "Unassigned")}</td>
                      <td>${renderPriorityBadge(t.priority)}</td>
                      <td>${renderTaskStatusBadge(t.status)}</td>
                      <td>
                        ${formatDate(t.due_date)}
                        ${t.is_overdue ? '<span class="badge badge-red" style="margin-left:4px;">Overdue</span>' : ""}
                      </td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          `
        }
      </div>
    `;
  } catch (err) {
    body.innerHTML = `<div class="empty-state"><h4>Error</h4><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function requestDeleteProject(projectId) {
  const project = allProjects.find((p) => p.id === projectId);
  if (!project) return;

  confirmAction({
    title: "Delete Project",
    message: `Are you sure you want to delete "${project.name}"? All ${project.task_count} associated task(s) will also be permanently removed.`,
    confirmText: "Delete Project",
    onConfirm: async () => {
      try {
        await api.deleteProject(projectId);
        showToast(`Project "${project.name}" deleted.`);
        await fetchAndRenderProjects();
      } catch (err) {
        showToast(err.message, "error", "Delete failed");
      }
    },
  });
}

document.addEventListener("DOMContentLoaded", () => {
  fetchAndRenderProjects();

  document.getElementById("addProjectBtn").addEventListener("click", openCreateProjectModal);
  document.getElementById("projectForm").addEventListener("submit", handleProjectFormSubmit);

  document.getElementById("projectSearchInput").addEventListener("input", () => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(fetchAndRenderProjects, 250);
  });

  document.getElementById("projectStatusFilter").addEventListener("change", fetchAndRenderProjects);

  document.getElementById("resetProjectFiltersBtn").addEventListener("click", () => {
    document.getElementById("projectSearchInput").value = "";
    document.getElementById("projectStatusFilter").value = "All";
    fetchAndRenderProjects();
  });
});
