import { apiRequest } from "./apiClient";

export function listDeployments({ service = "", page = 1, limit = 10 } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (service) params.set("service", service);

  return apiRequest(`/api/deployments?${params.toString()}`);
}

export function createDeployment(data) {
  return apiRequest("/api/deployments", {
    method: "POST",
    body: data,
  });
}

export function deleteDeployment(id) {
  return apiRequest(`/api/deployments/${id}`, {
    method: "DELETE",
  });
}
