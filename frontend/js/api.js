/**
 * Fetch API client for the Project Management System REST backend.
 * Connects Vanilla JavaScript frontend pages to Django REST Framework + MongoDB.
 */

const API_BASE_URL =
  window.PMS_API_BASE ||
  (window.location.hostname === "localhost"
    ? "http://localhost:8000/api"
    : "http://127.0.0.1:8000/api");

/**
 * Extract a clear, user-friendly error message from DRF error payloads.
 */
function formatApiError(payload, fallbackMessage) {
  if (!payload || typeof payload !== "object") {
    return fallbackMessage;
  }

  if (payload.details && typeof payload.details === "object") {
    const messages = [];
    for (const [field, errs] of Object.entries(payload.details)) {
      const label = field === "non_field_errors" ? "" : `${field.replaceAll("_", " ")}: `;
      if (Array.isArray(errs)) {
        messages.push(`${label}${errs.join(", ")}`);
      } else if (typeof errs === "string") {
        messages.push(`${label}${errs}`);
      }
    }
    if (messages.length > 0) {
      return messages.join(" | ");
    }
  }

  if (typeof payload.detail === "string") {
    return payload.detail;
  }
  if (typeof payload.error === "string") {
    return payload.error;
  }
  if (typeof payload.message === "string") {
    return payload.message;
  }
  return fallbackMessage;
}

/**
 * Build a URL query string from an object, omitting empty or "All" values.
 */
function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "" && value !== "All") {
      searchParams.append(key, String(value).trim());
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Core Fetch wrapper for JSON requests.
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch (networkErr) {
    throw new Error(
      "Cannot reach the Django backend server. Make sure it is running on port 8000."
    );
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  }

  if (!response.ok) {
    throw new Error(
      formatApiError(data, `Request failed with HTTP ${response.status}`)
    );
  }

  return data;
}

const api = {
  // Health / Root
  ping() {
    return apiRequest("/");
  },

  // Dashboard, Reports & Activities
  getDashboard() {
    return apiRequest("/dashboard/");
  },
  getReports() {
    return apiRequest("/reports/");
  },
  getActivities(params = {}) {
    return apiRequest(`/activities/${buildQueryString(params)}`);
  },

  // Projects
  getProjects(params = {}) {
    return apiRequest(`/projects/${buildQueryString(params)}`);
  },
  getProject(id) {
    return apiRequest(`/projects/${encodeURIComponent(id)}/`);
  },
  createProject(payload) {
    return apiRequest("/projects/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateProject(id, payload) {
    return apiRequest(`/projects/${encodeURIComponent(id)}/`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  deleteProject(id) {
    return apiRequest(`/projects/${encodeURIComponent(id)}/`, {
      method: "DELETE",
    });
  },

  // Tasks
  getTasks(params = {}) {
    return apiRequest(`/tasks/${buildQueryString(params)}`);
  },
  getTask(id) {
    return apiRequest(`/tasks/${encodeURIComponent(id)}/`);
  },
  createTask(payload) {
    return apiRequest("/tasks/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateTask(id, payload) {
    return apiRequest(`/tasks/${encodeURIComponent(id)}/`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  patchTask(id, payload) {
    return apiRequest(`/tasks/${encodeURIComponent(id)}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
  deleteTask(id) {
    return apiRequest(`/tasks/${encodeURIComponent(id)}/`, {
      method: "DELETE",
    });
  },

  // Team Members
  getMembers(params = {}) {
    return apiRequest(`/members/${buildQueryString(params)}`);
  },
  getMember(id) {
    return apiRequest(`/members/${encodeURIComponent(id)}/`);
  },
  createMember(payload) {
    return apiRequest("/members/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  updateMember(id, payload) {
    return apiRequest(`/members/${encodeURIComponent(id)}/`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  deleteMember(id) {
    return apiRequest(`/members/${encodeURIComponent(id)}/`, {
      method: "DELETE",
    });
  },
};
