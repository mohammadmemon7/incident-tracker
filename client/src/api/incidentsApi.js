import { apiRequest } from "./apiClient";

export function listIncidents({
  status = "",
  severity = "",
  service = "",
  page = 1,
  limit = 10,
} = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (status) params.set("status", status);
  if (severity) params.set("severity", severity);
  if (service) params.set("service", service);

  return apiRequest(`/api/incidents?${params.toString()}`);
}

export function createIncident(data) {
  return apiRequest("/api/incidents", {
    method: "POST",
    body: data,
  });
}

export function updateIncident(id, data) {
  return apiRequest(`/api/incidents/${id}`, {
    method: "PUT",
    body: data,
  });
}

export function updateIncidentStatus(id, status) {
  return apiRequest(`/api/incidents/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function deleteIncident(id) {
  return apiRequest(`/api/incidents/${id}`, {
    method: "DELETE",
  });
}

export function getIncidentStats() {
  return apiRequest("/api/incidents/stats");
}
