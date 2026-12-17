import { apiRequest } from "./apiClient";

export function listServices({ page = 1, limit = 10 } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  return apiRequest(`/api/services?${params.toString()}`);
}

export function createService(data) {
  return apiRequest("/api/services", {
    method: "POST",
    body: data,
  });
}

export function updateService(id, data) {
  return apiRequest(`/api/services/${id}`, {
    method: "PUT",
    body: data,
  });
}

export function deleteService(id) {
  return apiRequest(`/api/services/${id}`, {
    method: "DELETE",
  });
}
