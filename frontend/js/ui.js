/**
 * Shared UI helpers: sidebar drawer, toasts, modals, badges, formatting, and SVG charts.
 */

function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return escapeHtml(dateStr);
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return escapeHtml(dateStr);
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(isoStr) {
  if (!isoStr) return "—";
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return escapeHtml(isoStr);
  return dt.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getInitials(name) {
  if (!name) return "?";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function renderProjectStatusBadge(status) {
  const map = {
    Planning: "badge-purple",
    "In Progress": "badge-blue",
    "On Hold": "badge-amber",
    Completed: "badge-green",
  };
  const cls = map[status] || "badge-gray";
  return `<span class="badge ${cls}">${escapeHtml(status)}</span>`;
}

function renderTaskStatusBadge(status) {
  const map = {
    "To Do": "badge-gray",
    "In Progress": "badge-blue",
    Completed: "badge-green",
  };
  const cls = map[status] || "badge-gray";
  return `<span class="badge ${cls}">${escapeHtml(status)}</span>`;
}

function renderPriorityBadge(priority) {
  const map = {
    Low: "badge-green",
    Medium: "badge-amber",
    High: "badge-red",
  };
  const cls = map[priority] || "badge-gray";
  return `<span class="badge ${cls}">${escapeHtml(priority)}</span>`;
}

function renderProgressBar(progress) {
  const pct = Math.max(0, Math.min(100, Number(progress) || 0));
  const completeClass = pct === 100 ? "complete" : "";
  return `
    <div class="progress-wrap">
      <div class="progress-track">
        <div class="progress-fill ${completeClass}" style="width: ${pct}%"></div>
      </div>
      <span class="progress-label">${pct}%</span>
    </div>
  `;
}

/* ==========================================================================
   Toast Notifications
   ========================================================================== */

function ensureToastContainer() {
  let container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  return container;
}

function showToast(message, type = "success", title = null) {
  const container = ensureToastContainer();
  const titles = {
    success: "Success",
    error: "Error",
    info: "Notice",
  };

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-body">
      <strong>${escapeHtml(title || titles[type] || "Notice")}</strong>
      <p>${escapeHtml(message)}</p>
    </div>
    <button class="toast-close" aria-label="Close notification">&times;</button>
  `;

  toast.querySelector(".toast-close").addEventListener("click", () => {
    toast.remove();
  });

  container.appendChild(toast);
  setTimeout(() => {
    if (toast.parentNode) toast.remove();
  }, 4500);
}

/* ==========================================================================
   Modals & Confirmation Dialog
   ========================================================================== */

function openModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) {
    el.classList.add("open");
    document.body.style.overflow = "hidden";
  }
}

function closeModal(modalId) {
  const el = document.getElementById(modalId);
  if (el) {
    el.classList.remove("open");
    if (!document.querySelector(".modal-overlay.open")) {
      document.body.style.overflow = "";
    }
  }
}

function initModalCloseHandlers() {
  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        closeModal(overlay.id);
      }
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModal(btn.getAttribute("data-close-modal"));
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-overlay.open").forEach((m) => {
        closeModal(m.id);
      });
    }
  });
}

let pendingConfirmCallback = null;

function confirmAction({
  title = "Confirm Deletion",
  message = "Are you sure you want to proceed? This action cannot be undone.",
  confirmText = "Delete",
  onConfirm,
}) {
  let modal = document.getElementById("confirmModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "confirmModal";
    modal.className = "modal-overlay";
    modal.innerHTML = `
      <div class="modal-dialog modal-sm">
        <div class="modal-header">
          <h3 id="confirmModalTitle">Confirm Deletion</h3>
          <button type="button" class="modal-close" id="confirmCloseBtn">&times;</button>
        </div>
        <div class="modal-body">
          <p id="confirmModalMessage" style="margin:0;color:var(--text-secondary);"></p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" id="confirmCancelBtn">Cancel</button>
          <button type="button" class="btn btn-danger" id="confirmOkBtn">Delete</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const hide = () => closeModal("confirmModal");
    modal.querySelector("#confirmCloseBtn").addEventListener("click", hide);
    modal.querySelector("#confirmCancelBtn").addEventListener("click", hide);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) hide();
    });
    modal.querySelector("#confirmOkBtn").addEventListener("click", async () => {
      const okBtn = modal.querySelector("#confirmOkBtn");
      if (pendingConfirmCallback) {
        okBtn.disabled = true;
        try {
          await pendingConfirmCallback();
        } finally {
          okBtn.disabled = false;
          hide();
        }
      } else {
        hide();
      }
    });
  }

  modal.querySelector("#confirmModalTitle").textContent = title;
  modal.querySelector("#confirmModalMessage").textContent = message;
  modal.querySelector("#confirmOkBtn").textContent = confirmText;
  pendingConfirmCallback = onConfirm;
  openModal("confirmModal");
}

/* ==========================================================================
   Sidebar Navigation & API Health Status
   ========================================================================== */

function initLayout() {
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebarBackdrop");
  const toggleBtn = document.getElementById("menuToggleBtn");

  if (toggleBtn && sidebar && backdrop) {
    const closeDrawer = () => {
      sidebar.classList.remove("open");
      backdrop.classList.remove("open");
    };
    toggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("open");
      backdrop.classList.toggle("open");
    });
    backdrop.addEventListener("click", closeDrawer);
  }

  initModalCloseHandlers();
  checkBackendStatus();
}

async function checkBackendStatus() {
  const dot = document.getElementById("apiStatusDot");
  const text = document.getElementById("apiStatusText");
  if (!dot || !text) return;

  try {
    await api.ping();
    dot.className = "status-dot online";
    text.textContent = "MongoDB API Connected";
  } catch (err) {
    dot.className = "status-dot offline";
    text.textContent = "Backend Offline";
  }
}

/* ==========================================================================
   Pure Vanilla JS SVG Charts (Donut & Horizontal Bar)
   ========================================================================== */

function renderDonutChart(containerId, items) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const total = items.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  if (total === 0) {
    container.innerHTML = `
      <div class="empty-state" style="width:100%;padding:24px;">
        <p style="margin:0;">No records available yet to plot chart.</p>
      </div>
    `;
    return;
  }

  const size = 160;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const segments = items
    .filter((item) => item.value > 0)
    .map((item) => {
      const fraction = item.value / total;
      const dash = fraction * circumference;
      const circle = `
        <circle
          cx="${size / 2}"
          cy="${size / 2}"
          r="${radius}"
          fill="transparent"
          stroke="${item.color}"
          stroke-width="${strokeWidth}"
          stroke-dasharray="${dash} ${circumference - dash}"
          stroke-dashoffset="${-offset}"
          transform="rotate(-90 ${size / 2} ${size / 2})"
        >
          <title>${escapeHtml(item.label)}: ${item.value}</title>
        </circle>
      `;
      offset += dash;
      return circle;
    })
    .join("");

  const legend = items
    .map(
      (item) => `
      <div class="legend-item">
        <div class="legend-left">
          <span class="legend-swatch" style="background:${item.color};"></span>
          <span>${escapeHtml(item.label)}</span>
        </div>
        <span class="legend-value">${item.value}</span>
      </div>
    `
    )
    .join("");

  container.innerHTML = `
    <div class="chart-container">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-label="Chart">
        <circle
          cx="${size / 2}"
          cy="${size / 2}"
          r="${radius}"
          fill="transparent"
          stroke="#f1f5f9"
          stroke-width="${strokeWidth}"
        ></circle>
        ${segments}
        <text x="50%" y="48%" text-anchor="middle" font-size="22" font-weight="700" fill="#0f172a">${total}</text>
        <text x="50%" y="62%" text-anchor="middle" font-size="11" fill="#64748b">Total</text>
      </svg>
      <div class="chart-legend">${legend}</div>
    </div>
  `;
}

function renderBarChart(containerId, items) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const maxVal = Math.max(1, ...items.map((i) => Number(i.value) || 0));
  const total = items.reduce((s, i) => s + (Number(i.value) || 0), 0);

  if (total === 0) {
    container.innerHTML = `
      <div class="empty-state" style="width:100%;padding:24px;">
        <p style="margin:0;">No records available yet to plot chart.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:14px;">
      ${items
        .map((item) => {
          const val = Number(item.value) || 0;
          const pct = Math.round((val / maxVal) * 100);
          return `
            <div>
              <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;">
                <span style="font-weight:600;color:var(--text-primary);">${escapeHtml(item.label)}</span>
                <span style="font-weight:700;color:var(--text-secondary);">${val}</span>
              </div>
              <div class="progress-track" style="height:10px;">
                <div class="progress-fill" style="width:${pct}%;background:${item.color};"></div>
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", initLayout);
