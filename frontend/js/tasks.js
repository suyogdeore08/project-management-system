/**
 * Task Management controller — CRUD, project & member assignment,
 * inline status updates with automatic project progress recalculation,
 * overdue highlighting, and multi-criteria filtering.
 */

let allTasks = [];
let cachedProjects = [];
let cachedMembers = [];
let taskSearchTimer = null;

async function loadReferenceDropdowns() {
  try {
    const [projects, members] = await Promise.all([
      api.getProjects(),
      api.getMembers(),
    ]);
    cachedProjects = projects;
    cachedMembers = members;

    // Populate filter project select
    const filterProject = document.getElementById("taskProjectFilter");
    const currentFilterVal = filterProject.value;
    filterProject.innerHTML =
      `<option value="All">All Projects</option>` +
      projects
        .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`)
        .join("");

    // Check URL ?project_id= param on initial load
    const urlParams = new URLSearchParams(window.location.search);
    const urlProjectId = urlParams.get("project_id");
    if (urlProjectId && projects.some((p) => p.id === urlProjectId)) {
      filterProject.value = urlProjectId;
    } else if (currentFilterVal && currentFilterVal !== "All") {
      filterProject.value = currentFilterVal;
    }

    // Populate modal project select
    const modalProject = document.getElementById("taskProjectInput");
    modalProject.innerHTML =
      `<option value="">Select a project...</option>` +
      projects
        .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`)
        .join("");

    // Populate modal member select
    const modalMember = document.getElementById("taskMemberInput");
    modalMember.innerHTML =
      `<option value="">Unassigned (Optional)</option>` +
      members
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.role)})</option>`
        )
        .join("");
  } catch (err) {
    showToast(err.message, "error", "Failed to load projects/members");
  }
}

async function fetchAndRenderTasks() {
  const container = document.getElementById("tasksTableContainer");
  const search = document.getElementById("taskSearchInput").value.trim();
  const project_id = document.getElementById("taskProjectFilter").value;
  const status = document.getElementById("taskStatusFilter").value;
  const priority = document.getElementById("taskPriorityFilter").value;
  const overdue = document.getElementById("taskOverdueFilter").checked ? "true" : "";

  container.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading tasks...</div>`;

  try {
    allTasks = await api.getTasks({
      search,
      project_id,
      status,
      priority,
      overdue,
    });

    document.getElementById("taskCountLabel").textContent = `${allTasks.length} task${
      allTasks.length === 1 ? "" : "s"
    }`;

    if (allTasks.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>No tasks match your filters</h4>
          <p>Create a new task or reset filters to view all tasks.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="openCreateTaskModal()">New Task</button>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Task</th>
            <th>Project</th>
            <th>Assigned To</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Due Date</th>
            <th style="text-align:right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${allTasks
            .map(
              (t) => `
            <tr class="${t.is_overdue ? "row-overdue" : ""}">
              <td>
                <strong>${escapeHtml(t.title)}</strong>
                <div style="font-size:12px;color:var(--text-muted);max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                  ${escapeHtml(t.description || "No description")}
                </div>
              </td>
              <td>
                <span class="badge badge-blue">${escapeHtml(t.project_name || "Unknown")}</span>
              </td>
              <td>${escapeHtml(t.assigned_member_name || "Unassigned")}</td>
              <td>${renderPriorityBadge(t.priority)}</td>
              <td>
                <select class="inline-status-select" aria-label="Change task status" onchange="quickUpdateTaskStatus('${escapeHtml(t.id)}', this.value)">
                  <option value="To Do" ${t.status === "To Do" ? "selected" : ""}>To Do</option>
                  <option value="In Progress" ${t.status === "In Progress" ? "selected" : ""}>In Progress</option>
                  <option value="Completed" ${t.status === "Completed" ? "selected" : ""}>Completed</option>
                </select>
              </td>
              <td style="white-space:nowrap;">
                <div>${formatDate(t.due_date)}</div>
                ${t.is_overdue ? '<span class="badge badge-red" style="margin-top:4px;">Overdue</span>' : ""}
              </td>
              <td style="text-align:right;white-space:nowrap;">
                <button class="btn-icon" title="Edit Task" onclick="openEditTaskModal('${escapeHtml(t.id)}')">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn-icon danger" title="Delete Task" onclick="requestDeleteTask('${escapeHtml(t.id)}')">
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
    showToast(err.message, "error", "Failed to load tasks");
    container.innerHTML = `<div class="empty-state"><h4>Error loading tasks</h4><p>${escapeHtml(err.message)}</p></div>`;
  }
}

async function openCreateTaskModal() {
  if (cachedProjects.length === 0) {
    await loadReferenceDropdowns();
  }
  if (cachedProjects.length === 0) {
    showToast("Create a project first before adding tasks.", "info");
    return;
  }

  document.getElementById("taskForm").reset();
  document.getElementById("taskIdInput").value = "";
  document.getElementById("taskModalTitle").textContent = "New Task";
  document.getElementById("saveTaskBtn").textContent = "Create Task";

  const activeProjectFilter = document.getElementById("taskProjectFilter").value;
  if (activeProjectFilter && activeProjectFilter !== "All") {
    document.getElementById("taskProjectInput").value = activeProjectFilter;
  }

  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  document.getElementById("taskDueInput").value = nextWeek;
  document.getElementById("taskPriorityInput").value = "Medium";
  document.getElementById("taskStatusInput").value = "To Do";
  openModal("taskModal");
}

function openEditTaskModal(taskId) {
  const task = allTasks.find((t) => t.id === taskId);
  if (!task) return;

  document.getElementById("taskIdInput").value = task.id;
  document.getElementById("taskTitleInput").value = task.title;
  document.getElementById("taskDescInput").value = task.description || "";
  document.getElementById("taskProjectInput").value = task.project_id || "";
  document.getElementById("taskMemberInput").value = task.assigned_member_id || "";
  document.getElementById("taskPriorityInput").value = task.priority;
  document.getElementById("taskStatusInput").value = task.status;
  document.getElementById("taskDueInput").value = task.due_date;

  document.getElementById("taskModalTitle").textContent = "Edit Task";
  document.getElementById("saveTaskBtn").textContent = "Update Task";
  openModal("taskModal");
}

async function handleTaskFormSubmit(event) {
  event.preventDefault();

  const id = document.getElementById("taskIdInput").value.trim();
  const memberVal = document.getElementById("taskMemberInput").value;
  const payload = {
    title: document.getElementById("taskTitleInput").value.trim(),
    description: document.getElementById("taskDescInput").value.trim(),
    project_id: document.getElementById("taskProjectInput").value,
    assigned_member_id: memberVal || null,
    priority: document.getElementById("taskPriorityInput").value,
    status: document.getElementById("taskStatusInput").value,
    due_date: document.getElementById("taskDueInput").value,
  };

  if (!payload.title) {
    showToast("Task title is required.", "error");
    return;
  }
  if (!payload.project_id) {
    showToast("Please select an associated project.", "error");
    return;
  }

  const saveBtn = document.getElementById("saveTaskBtn");
  saveBtn.disabled = true;

  try {
    if (id) {
      await api.updateTask(id, payload);
      showToast(`Task "${payload.title}" updated and project progress recalculated.`);
    } else {
      await api.createTask(payload);
      showToast(`Task "${payload.title}" created and project progress updated.`);
    }
    closeModal("taskModal");
    await fetchAndRenderTasks();
  } catch (err) {
    showToast(err.message, "error", "Could not save task");
  } finally {
    saveBtn.disabled = false;
  }
}

async function quickUpdateTaskStatus(taskId, newStatus) {
  try {
    await api.patchTask(taskId, { status: newStatus });
    showToast(`Status updated to "${newStatus}". Project progress recalculated.`);
    await fetchAndRenderTasks();
  } catch (err) {
    showToast(err.message, "error", "Status update failed");
    await fetchAndRenderTasks();
  }
}

function requestDeleteTask(taskId) {
  const task = allTasks.find((t) => t.id === taskId);
  if (!task) return;

  confirmAction({
    title: "Delete Task",
    message: `Are you sure you want to delete task "${task.title}"? Project progress will be recalculated automatically.`,
    confirmText: "Delete Task",
    onConfirm: async () => {
      try {
        await api.deleteTask(taskId);
        showToast(`Task "${task.title}" deleted.`);
        await fetchAndRenderTasks();
      } catch (err) {
        showToast(err.message, "error", "Delete failed");
      }
    },
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  await loadReferenceDropdowns();
  await fetchAndRenderTasks();

  document.getElementById("addTaskBtn").addEventListener("click", openCreateTaskModal);
  document.getElementById("taskForm").addEventListener("submit", handleTaskFormSubmit);

  document.getElementById("taskSearchInput").addEventListener("input", () => {
    clearTimeout(taskSearchTimer);
    taskSearchTimer = setTimeout(fetchAndRenderTasks, 250);
  });

  document.getElementById("taskProjectFilter").addEventListener("change", fetchAndRenderTasks);
  document.getElementById("taskStatusFilter").addEventListener("change", fetchAndRenderTasks);
  document.getElementById("taskPriorityFilter").addEventListener("change", fetchAndRenderTasks);
  document.getElementById("taskOverdueFilter").addEventListener("change", fetchAndRenderTasks);

  document.getElementById("resetTaskFiltersBtn").addEventListener("click", () => {
    document.getElementById("taskSearchInput").value = "";
    document.getElementById("taskProjectFilter").value = "All";
    document.getElementById("taskStatusFilter").value = "All";
    document.getElementById("taskPriorityFilter").value = "All";
    document.getElementById("taskOverdueFilter").checked = false;
    fetchAndRenderTasks();
  });
});
