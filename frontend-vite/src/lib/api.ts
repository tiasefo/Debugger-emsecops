const API_BASE = (import.meta as any).env?.VITE_API_URL || "http://10.0.0.225:4000";

async function fetchJson<T>(path: string, opts?: RequestInit): Promise<T> {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opts?.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  // Health
  health: () => fetchJson("/health"),

  // Auth
  login: (email: string, password: string) =>
    fetchJson("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (body: any) => fetchJson("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),

  // Users
  users: (params?: string) => fetchJson(`/api/v1/users${params ? "?" + params : ""}`),
  user: (id: string) => fetchJson(`/api/v1/users/${id}`),
  createUser: (body: any) => fetchJson("/api/v1/users", { method: "POST", body: JSON.stringify(body) }),
  updateUser: (id: string, body: any) => fetchJson(`/api/v1/users/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteUser: (id: string) => fetchJson(`/api/v1/users/${id}`, { method: "DELETE" }),

  // Tenants
  tenants: () => fetchJson("/api/v1/tenants"),
  tenant: (id: string) => fetchJson(`/api/v1/tenants/${id}`),
  createTenant: (body: any) => fetchJson("/api/v1/tenants", { method: "POST", body: JSON.stringify(body) }),
  updateTenant: (id: string, body: any) => fetchJson(`/api/v1/tenants/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteTenant: (id: string) => fetchJson(`/api/v1/tenants/${id}`, { method: "DELETE" }),

  // Incidents
  incidents: (params?: string) => fetchJson(`/api/v1/incidents${params ? "?" + params : ""}`),
  incident: (id: string) => fetchJson(`/api/v1/incidents/${id}`),
  createIncident: (body: any) => fetchJson("/api/v1/incidents", { method: "POST", body: JSON.stringify(body) }),
  updateIncidentStatus: (id: string, status: string, resolvedBy?: string) =>
    fetchJson(`/api/v1/incidents/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, resolvedBy }) }),

  // Scans
  scans: (params?: string) => fetchJson(`/api/v1/scans${params ? "?" + params : ""}`),
  scan: (id: string) => fetchJson(`/api/v1/scans/${id}`),
  createScan: (body: any) => fetchJson("/api/v1/scans", { method: "POST", body: JSON.stringify(body) }),
  applyFix: (scanId: string, findingId: string, applyFix = false) =>
    fetchJson(`/api/v1/scans/${scanId}/fix/${findingId}`, { method: "POST", body: JSON.stringify({ applyFix }) }),
  analyzers: () => fetchJson("/api/v1/analyzers"),

  // Rules
  rules: (params?: string) => fetchJson(`/api/v1/rules${params ? "?" + params : ""}`),
  rule: (id: string) => fetchJson(`/api/v1/rules/${id}`),
  createRule: (body: any) => fetchJson("/api/v1/rules", { method: "POST", body: JSON.stringify(body) }),
  updateRule: (id: string, body: any) => fetchJson(`/api/v1/rules/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteRule: (id: string) => fetchJson(`/api/v1/rules/${id}`, { method: "DELETE" }),
  loadRule: (id: string) => fetchJson(`/api/v1/rules/${id}/load`, { method: "POST" }),
  unloadRule: (id: string) => fetchJson(`/api/v1/rules/${id}/unload`, { method: "POST" }),
  evaluateRule: (id: string) => fetchJson(`/api/v1/rules/${id}/evaluate`, { method: "POST" }),

  // Notifications
  notifications: (params?: string) => fetchJson(`/api/v1/notifications${params ? "?" + params : ""}`),
  notify: (body: any) => fetchJson("/api/v1/notify", { method: "POST", body: JSON.stringify(body) }),
  markRead: (id: string) => fetchJson(`/api/v1/notifications/${id}/read`, { method: "POST" }),
  deleteNotification: (id: string) => fetchJson(`/api/v1/notifications/${id}`, { method: "DELETE" }),

  // API Keys
  apiKeys: (params?: string) => fetchJson(`/api/v1/api-keys${params ? "?" + params : ""}`),
  createApiKey: (body: any) => fetchJson("/api/v1/api-keys", { method: "POST", body: JSON.stringify(body) }),
  revokeApiKey: (id: string) => fetchJson(`/api/v1/api-keys/${id}`, { method: "DELETE" }),

  // Observability
  metrics: (projectId: string, timeRange = "1h") => fetchJson(`/api/v1/metrics/${projectId}?timeRange=${timeRange}`),
  storeMetrics: (body: any) => fetchJson("/api/v1/metrics", { method: "POST", body: JSON.stringify(body) }),
  logs: (projectId: string, query = "") => fetchJson(`/api/v1/logs/${projectId}${query ? "?query=" + encodeURIComponent(query) : ""}`),
  storeLogs: (body: any) => fetchJson("/api/v1/logs", { method: "POST", body: JSON.stringify(body) }),
  traces: (projectId: string, query = "") => fetchJson(`/api/v1/traces/${projectId}${query ? "?query=" + encodeURIComponent(query) : ""}`),
  storeTraces: (body: any) => fetchJson("/api/v1/traces", { method: "POST", body: JSON.stringify(body) }),
  batchIngest: (body: any) => fetchJson("/api/v1/batch", { method: "POST", body: JSON.stringify(body) }),

  // Audit Log
  auditLog: (params?: string) => fetchJson(`/api/v1/audit-log${params ? "?" + params : ""}`),

  // Feature Flags
  flags: () => fetchJson("/api/v1/flags"),
  updateFlag: (name: string, body: any) => fetchJson(`/api/v1/flags/${encodeURIComponent(name)}`, { method: "PUT", body: JSON.stringify(body) }),

  // Admin
  platform: () => fetchJson("/api/v1/admin/platform"),

  // Analysis
  analyzeFiles: (formData: FormData) => {
    const token = localStorage.getItem("token");
    return fetch(`${API_BASE}/api/v1/analyze/files`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }).then((r) => r.json());
  },
  analyzeRepo: (body: { repoUrl: string; branch?: string; token?: string; scanTypes?: string[] }) =>
    fetchJson("/api/v1/analyze/repo", { method: "POST", body: JSON.stringify(body) }),
  analyzeZip: (formData: FormData) => {
    const token = localStorage.getItem("token");
    return fetch(`${API_BASE}/api/v1/analyze/zip`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }).then((r) => r.json());
  },
  scanById: (scanId: string) => fetchJson(`/api/v1/scan/${scanId}`),
  scanStream: (scanId: string) => new EventSource(`${API_BASE}/api/v1/scan/${scanId}/stream`),

  // Billing
  billingPlans: () => fetchJson("/api/v1/billing/plans"),
  subscription: () => fetchJson("/api/v1/billing/subscription"),
  credits: () => fetchJson("/api/v1/billing/credits"),
  subscribe: (body: { planId: string }) =>
    fetchJson("/api/v1/billing/subscribe", { method: "POST", body: JSON.stringify(body) }),
  purchaseCredits: (body: { packageId: string }) =>
    fetchJson("/api/v1/billing/credits/purchase", { method: "POST", body: JSON.stringify(body) }),
  captureCreditsOrder: (body: { orderId: string }) =>
    fetchJson("/api/v1/billing/credits/capture", { method: "POST", body: JSON.stringify(body) }),

  // Chat / AI Assistant
  chat: (message: string, messages?: Array<{ role: string; content: string }>) =>
    fetchJson("/api/v1/chat", { method: "POST", body: JSON.stringify({ message, messages }) }),
  chatModels: () => fetchJson("/api/v1/chat/models"),

  // Sandbox
  sandboxInfo: () => fetchJson("/api/v1/sandbox/info"),
  sandboxKeys: () => fetchJson("/api/v1/sandbox/keys"),
  createSandboxKey: (name?: string) =>
    fetchJson("/api/v1/sandbox/keys", { method: "POST", body: JSON.stringify({ name }) }),
  revokeSandboxKey: (id: string) =>
    fetchJson(`/api/v1/sandbox/keys/${id}`, { method: "DELETE" }),
  sandboxCredits: () => fetchJson("/api/v1/sandbox/credits"),

  // Support / GLPI Ticketing
  createSupportTicket: (body: { title: string; description: string; priority?: string; category?: string }) =>
    fetchJson("/api/v1/support/ticket", { method: "POST", body: JSON.stringify(body) }),
  supportTickets: () => fetchJson("/api/v1/support/tickets"),

  // Admin extras
  adminPlatform: () => fetchJson("/api/v1/admin/platform"),
  adminDashboardStats: () => fetchJson("/api/v1/admin/dashboard-stats"),
};
