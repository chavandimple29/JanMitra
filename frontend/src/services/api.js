const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "janmitra_admin_token";
const RECENT_IDS_KEY = "janmitra_citizen_complaint_ids";

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      (data && typeof data === "object" && (data.detail || data.message)) ||
      `Request failed with status ${response.status}`;
    const err = new Error(typeof message === "string" ? message : JSON.stringify(message));
    err.status = response.status;
    throw err;
  }

  return data;
}

export const api = {
  health() {
    return request("/api/health");
  },

  analyzePreview({ description, language, location = "" }) {
    return request("/api/complaints/analyze-preview", {
      method: "POST",
      body: JSON.stringify({ description, language, location }),
    });
  },

  generateApplication({ transcript, language, area = "", applicant_name = "" }) {
    const langMap = { en: "en-IN", hi: "hi-IN", gu: "gu-IN" };
    return request("/api/complaints/generate", {
      method: "POST",
      body: JSON.stringify({
        transcript,
        language: langMap[language] || language || "en-IN",
        area,
        applicant_name,
      }),
    });
  },

  checkDuplicate({ description, language, location = "" }) {
    return request("/api/complaints/check-duplicate", {
      method: "POST",
      body: JSON.stringify({ description, language, location }),
    });
  },

  submitComplaint({
    description,
    language,
    location,
    application_text = null,
    applicant_name = null,
  }) {
    const body = { description, language, location };
    if (application_text) body.application_text = application_text;
    if (applicant_name) body.applicant_name = applicant_name;
    return request("/api/complaints", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  listPublicComplaints(params = {}) {
    const search = new URLSearchParams();
    if (params.limit) search.set("limit", String(params.limit));
    if (params.offset) search.set("offset", String(params.offset));
    if (params.status) search.set("status", params.status);
    const qs = search.toString();
    return request(`/api/complaints${qs ? `?${qs}` : ""}`);
  },

  trackComplaint(complaintNumber) {
    const encoded = encodeURIComponent(complaintNumber.trim());
    return request(`/api/complaints/${encoded}`);
  },

  getHotspots(filters = {}) {
    const search = new URLSearchParams();
    if (filters.category) search.set("category", filters.category);
    if (filters.status) search.set("status", filters.status);
    if (filters.date_from) search.set("date_from", filters.date_from);
    if (filters.date_to) search.set("date_to", filters.date_to);
    const qs = search.toString();
    return request(`/api/analytics/hotspots${qs ? `?${qs}` : ""}`);
  },

  adminLogin(email, password) {
    return request("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  adminMe(token) {
    return request("/api/admin/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  adminStats(token) {
    return request("/api/admin/stats", {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  adminAnalytics(token, filters = {}) {
    const search = new URLSearchParams();
    if (filters.category) search.set("category", filters.category);
    if (filters.status) search.set("status", filters.status);
    if (filters.date_from) search.set("date_from", filters.date_from);
    if (filters.date_to) search.set("date_to", filters.date_to);
    const qs = search.toString();
    return request(`/api/admin/analytics${qs ? `?${qs}` : ""}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  adminListComplaints(token, filters = {}) {
    const search = new URLSearchParams();
    if (filters.q) search.set("q", filters.q);
    if (filters.category) search.set("category", filters.category);
    if (filters.priority) search.set("priority", filters.priority);
    if (filters.status) search.set("status", filters.status);
    if (filters.language) search.set("language", filters.language);
    if (filters.date_from) search.set("date_from", filters.date_from);
    if (filters.date_to) search.set("date_to", filters.date_to);
    if (filters.limit) search.set("limit", String(filters.limit));
    const qs = search.toString();
    return request(`/api/admin/complaints${qs ? `?${qs}` : ""}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  adminUpdateStatus(token, complaintId, { status, priority, assigned_department, note }) {
    const body = { status };
    if (priority) body.priority = priority;
    if (assigned_department !== undefined) body.assigned_department = assigned_department;
    if (note) body.note = note;
    return request(`/api/admin/complaints/${complaintId}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  },

  adminDemoStatus(token) {
    return request("/api/admin/demo/status", {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  adminDemoLoad(token) {
    return request("/api/admin/demo/load", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  adminDemoClear(token) {
    return request("/api/admin/demo/clear", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};

export function getStoredAdminToken() {
  return sessionStorage.getItem(TOKEN_KEY) || "";
}

export function setStoredAdminToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

export function saveSubmittedComplaintId(complaintNumber) {
  try {
    const existing = getSavedComplaintIds();
    const updated = [
      complaintNumber,
      ...existing.filter((id) => id !== complaintNumber),
    ].slice(0, 15);
    localStorage.setItem(RECENT_IDS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedComplaintIds() {
  try {
    const raw = localStorage.getItem(RECENT_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
