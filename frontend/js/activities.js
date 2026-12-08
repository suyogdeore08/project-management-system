/**
 * Activity Log controller — fetches and filters chronological events from /api/activities/.
 */

async function loadActivities() {
  const container = document.getElementById("activitiesListContainer");
  const entity_type = document.getElementById("activityTypeFilter").value;

  container.innerHTML = `<div class="loading-state"><div class="spinner"></div>Loading activities...</div>`;

  try {
    const activities = await api.getActivities({ entity_type, limit: 100 });
    document.getElementById("activityCountLabel").textContent = `${activities.length} event${
      activities.length === 1 ? "" : "s"
    }`;

    if (activities.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h4>No activities recorded</h4>
          <p>Events will appear automatically as you manage projects, tasks, and members.</p>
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
            const typeBadge =
              a.entity_type === "task"
                ? '<span class="badge badge-green">Task</span>'
                : a.entity_type === "member"
                ? '<span class="badge badge-purple">Team</span>'
                : '<span class="badge badge-blue">Project</span>';

            return `
              <div class="activity-item">
                <div class="activity-dot ${dotClass}">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                </div>
                <div class="activity-content" style="flex:1;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                    <strong>${escapeHtml(a.action)}</strong>
                    ${typeBadge}
                  </div>
                  <p>${escapeHtml(a.description)}</p>
                  <span class="activity-time">${formatDateTime(a.created_at)}</span>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  } catch (err) {
    showToast(err.message, "error", "Failed to load activity log");
    container.innerHTML = `<div class="empty-state"><h4>Error loading activities</h4><p>${escapeHtml(err.message)}</p></div>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadActivities();
  document.getElementById("activityTypeFilter").addEventListener("change", loadActivities);
  document.getElementById("refreshActivitiesBtn").addEventListener("click", () => {
    loadActivities();
    showToast("Activity log refreshed.", "info");
  });
});
