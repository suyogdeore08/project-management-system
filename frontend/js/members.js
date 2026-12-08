/**
 * Team Management controller — CRUD, search, email validation,
 * unique email enforcement, and viewing tasks assigned to a member.
 */

let allMembers = [];
let memberSearchTimer = null;

async function fetchAndRenderMembers() {
  const container = document.getElementById("membersTableContainer");
  const search = document.getElementById("memberSearchInput").value.trim();

  container.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading team members...</div>`;

  try {
    allMembers = await api.getMembers({ search });
    document.getElementById("memberCountLabel").textContent = `${allMembers.length} member${
      allMembers.length === 1 ? "" : "s"
    }`;

    if (allMembers.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>No team members found</h4>
          <p>Add team members to start assigning tasks.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="openCreateMemberModal()">Add Member</button>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Member</th>
            <th>Role</th>
            <th>Email Address</th>
            <th>Assigned Tasks</th>
            <th>Joined</th>
            <th style="text-align:right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${allMembers
            .map(
              (m) => `
            <tr>
              <td>
                <div class="member-cell">
                  <span class="avatar">${escapeHtml(getInitials(m.name))}</span>
                  <div>
                    <strong>${escapeHtml(m.name)}</strong>
                    <div style="font-size:11px;font-family:monospace;color:var(--text-muted);">${escapeHtml(m.id)}</div>
                  </div>
                </div>
              </td>
              <td><span class="badge badge-blue">${escapeHtml(m.role)}</span></td>
              <td>${escapeHtml(m.email)}</td>
              <td>
                <button type="button" class="btn btn-secondary btn-sm" onclick="viewMemberTasks('${escapeHtml(m.id)}')">
                  ${m.assigned_task_count} Task${m.assigned_task_count === 1 ? "" : "s"}
                </button>
              </td>
              <td style="white-space:nowrap;">${formatDateTime(m.created_at)}</td>
              <td style="text-align:right;white-space:nowrap;">
                <button class="btn-icon" title="View Assigned Tasks" onclick="viewMemberTasks('${escapeHtml(m.id)}')">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                </button>
                <button class="btn-icon" title="Edit Member" onclick="openEditMemberModal('${escapeHtml(m.id)}')">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn-icon danger" title="Delete Member" onclick="requestDeleteMember('${escapeHtml(m.id)}')">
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
    showToast(err.message, "error", "Failed to load team members");
    container.innerHTML = `<div class="empty-state"><h4>Error loading team</h4><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function openCreateMemberModal() {
  document.getElementById("memberForm").reset();
  document.getElementById("memberIdInput").value = "";
  document.getElementById("memberModalTitle").textContent = "Add Team Member";
  document.getElementById("saveMemberBtn").textContent = "Add Member";
  openModal("memberModal");
}

function openEditMemberModal(memberId) {
  const member = allMembers.find((m) => m.id === memberId);
  if (!member) return;

  document.getElementById("memberIdInput").value = member.id;
  document.getElementById("memberNameInput").value = member.name;
  document.getElementById("memberRoleInput").value = member.role;
  document.getElementById("memberEmailInput").value = member.email;

  document.getElementById("memberModalTitle").textContent = "Edit Team Member";
  document.getElementById("saveMemberBtn").textContent = "Update Member";
  openModal("memberModal");
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function handleMemberFormSubmit(event) {
  event.preventDefault();

  const id = document.getElementById("memberIdInput").value.trim();
  const payload = {
    name: document.getElementById("memberNameInput").value.trim(),
    role: document.getElementById("memberRoleInput").value.trim(),
    email: document.getElementById("memberEmailInput").value.trim().toLowerCase(),
  };

  if (!payload.name || !payload.role) {
    showToast("Full name and role are required.", "error");
    return;
  }
  if (!isValidEmail(payload.email)) {
    showToast("Please enter a valid email address.", "error");
    return;
  }

  const saveBtn = document.getElementById("saveMemberBtn");
  saveBtn.disabled = true;

  try {
    if (id) {
      await api.updateMember(id, payload);
      showToast(`Team member "${payload.name}" updated.`);
    } else {
      await api.createMember(payload);
      showToast(`Team member "${payload.name}" added.`);
    }
    closeModal("memberModal");
    await fetchAndRenderMembers();
  } catch (err) {
    showToast(err.message, "error", "Could not save member");
  } finally {
    saveBtn.disabled = false;
  }
}

async function viewMemberTasks(memberId) {
  const body = document.getElementById("memberTasksBody");
  body.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading assigned tasks...</div>`;
  openModal("memberTasksModal");

  try {
    const member = await api.getMember(memberId);
    document.getElementById("memberTasksTitle").textContent = `${member.name} — Assigned Tasks`;
    const tasks = member.tasks || [];

    body.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;padding:12px 14px;background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:var(--radius-sm);margin-bottom:16px;">
        <span class="avatar">${escapeHtml(getInitials(member.name))}</span>
        <div>
          <strong>${escapeHtml(member.name)}</strong>
          <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(member.role)} &bull; ${escapeHtml(member.email)}</div>
        </div>
      </div>
      ${
        tasks.length === 0
          ? `<div class="empty-state" style="padding:24px;"><p style="margin:0;">No tasks are currently assigned to ${escapeHtml(member.name)}.</p></div>`
          : `
          <div class="table-responsive" style="border:1px solid var(--border-color);border-radius:var(--radius-sm);">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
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
                    <td><span class="badge badge-blue">${escapeHtml(t.project_name || "Unknown")}</span></td>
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
    `;
  } catch (err) {
    body.innerHTML = `<div class="empty-state"><h4>Error</h4><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function requestDeleteMember(memberId) {
  const member = allMembers.find((m) => m.id === memberId);
  if (!member) return;

  confirmAction({
    title: "Remove Team Member",
    message: `Are you sure you want to remove "${member.name}"? Their assigned tasks will become unassigned.`,
    confirmText: "Remove Member",
    onConfirm: async () => {
      try {
        await api.deleteMember(memberId);
        showToast(`Team member "${member.name}" removed.`);
        await fetchAndRenderMembers();
      } catch (err) {
        showToast(err.message, "error", "Delete failed");
      }
    },
  });
}

document.addEventListener("DOMContentLoaded", () => {
  fetchAndRenderMembers();

  document.getElementById("addMemberBtn").addEventListener("click", openCreateMemberModal);
  document.getElementById("memberForm").addEventListener("submit", handleMemberFormSubmit);

  document.getElementById("memberSearchInput").addEventListener("input", () => {
    clearTimeout(memberSearchTimer);
    memberSearchTimer = setTimeout(fetchAndRenderMembers, 250);
  });

  document.getElementById("resetMemberFiltersBtn").addEventListener("click", () => {
    document.getElementById("memberSearchInput").value = "";
    fetchAndRenderMembers();
  });
});
