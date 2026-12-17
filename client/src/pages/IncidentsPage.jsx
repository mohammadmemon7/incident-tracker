import { useState } from "react";
import {
  createIncident,
  deleteIncident,
  listIncidents,
  updateIncident,
  updateIncidentStatus,
} from "../api/incidentsApi";
import { listServices } from "../api/servicesApi";
import ErrorMessage from "../components/ErrorMessage";
import Pagination from "../components/Pagination";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import { useFetch } from "../hooks/useFetch";

const INITIAL_FORM = {
  title: "",
  service: "",
  severity: "medium",
  status: "open",
  reportedBy: "",
  description: "",
};

const INITIAL_FILTERS = {
  status: "",
  severity: "",
  service: "",
};

export default function IncidentsPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const {
    data: servicesData,
    loading: servicesLoading,
    error: servicesError,
  } = useFetch(() => listServices({ page: 1, limit: 50 }), []);

  const { data, loading, error, refetch } = useFetch(
    () => listIncidents({ ...filters, page, limit: 10 }),
    [filters.status, filters.severity, filters.service, page]
  );

  const services = servicesData?.data || [];
  const incidents = data?.data || [];

  function resetForm() {
    setForm(INITIAL_FORM);
    setEditingId(null);
    setFieldErrors({});
    setFormError("");
  }

  function handleFilterChange(e) {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  }

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validateClient() {
    const errs = {};
    if (!form.title.trim()) {
      errs.title = "Incident title is required.";
    }
    if (!form.service) {
      errs.service = "Service is required.";
    }
    if (!form.severity) {
      errs.severity = "Severity is required.";
    }
    if (!form.reportedBy.trim()) {
      errs.reportedBy = "Reporter is required.";
    }
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setActionError("");

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});

    try {
      const payload = {
        title: form.title.trim(),
        service: form.service,
        severity: form.severity,
        reportedBy: form.reportedBy.trim(),
        description: form.description,
      };

      if (editingId) {
        payload.status = form.status;
        await updateIncident(editingId, payload);
      } else {
        await createIncident(payload);
        setPage(1);
      }

      resetForm();
      refetch();
    } catch (err) {
      if (err.errors) {
        setFieldErrors(err.errors);
      }
      setFormError(err.message || "Failed to save incident.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(incident) {
    setEditingId(incident._id);
    setForm({
      title: incident.title || "",
      service: incident.service?._id || incident.service || "",
      severity: incident.severity || "medium",
      status: incident.status || "open",
      reportedBy: incident.reportedBy || "",
      description: incident.description || "",
    });
    setFieldErrors({});
    setFormError("");
    setActionError("");
  }

  async function handleQuickStatusChange(incidentId, nextStatus) {
    setActionError("");
    setStatusUpdatingId(incidentId);

    try {
      await updateIncidentStatus(incidentId, nextStatus);
      refetch();
    } catch (err) {
      setActionError(err.message || "Failed to update status.");
    } finally {
      setStatusUpdatingId(null);
    }
  }

  async function handleDelete(incident) {
    if (!window.confirm(`Delete incident "${incident.title}"?`)) {
      return;
    }

    setActionError("");
    setDeletingId(incident._id);

    try {
      await deleteIncident(incident._id);
      if (editingId === incident._id) {
        resetForm();
      }
      if (incidents.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        refetch();
      }
    } catch (err) {
      setActionError(err.message || "Failed to delete incident.");
    } finally {
      setDeletingId(null);
    }
  }

  const hasActiveFilters =
    Boolean(filters.status) ||
    Boolean(filters.severity) ||
    Boolean(filters.service);

  return (
    <div className="page">
      <div className="page-header">
        <h1>Incidents</h1>
      </div>

      <section className="card">
        <h2>{editingId ? "Edit Incident" : "Report Incident"}</h2>
        <ErrorMessage
          message={formError}
          onDismiss={() => setFormError("")}
        />
        {servicesError && (
          <ErrorMessage
            message={`Could not load services for dropdown: ${servicesError}`}
          />
        )}

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="inc-title">Title *</label>
            <input
              id="inc-title"
              name="title"
              value={form.title}
              onChange={handleFormChange}
              placeholder="e.g. Elevated 502 errors on /login"
            />
            {fieldErrors.title && (
              <span className="field-error">{fieldErrors.title}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="inc-service">Service *</label>
            <select
              id="inc-service"
              name="service"
              value={form.service}
              onChange={handleFormChange}
              disabled={servicesLoading}
            >
              <option value="">
                {servicesLoading ? "Loading services..." : "Select a service"}
              </option>
              {services.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name}
                </option>
              ))}
            </select>
            {fieldErrors.service && (
              <span className="field-error">{fieldErrors.service}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="inc-severity">Severity *</label>
            <select
              id="inc-severity"
              name="severity"
              value={form.severity}
              onChange={handleFormChange}
            >
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
              <option value="critical">critical</option>
            </select>
            {fieldErrors.severity && (
              <span className="field-error">{fieldErrors.severity}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="inc-reporter">Reported By *</label>
            <input
              id="inc-reporter"
              name="reportedBy"
              value={form.reportedBy}
              onChange={handleFormChange}
              placeholder="e.g. alice"
            />
            {fieldErrors.reportedBy && (
              <span className="field-error">{fieldErrors.reportedBy}</span>
            )}
          </div>

          {editingId && (
            <div className="form-field">
              <label htmlFor="inc-status">Status</label>
              <select
                id="inc-status"
                name="status"
                value={form.status}
                onChange={handleFormChange}
              >
                <option value="open">open</option>
                <option value="investigating">investigating</option>
                <option value="resolved">resolved</option>
              </select>
              {fieldErrors.status && (
                <span className="field-error">{fieldErrors.status}</span>
              )}
            </div>
          )}

          <div className="form-field form-field-full">
            <label htmlFor="inc-desc">Description</label>
            <textarea
              id="inc-desc"
              name="description"
              rows={2}
              value={form.description}
              onChange={handleFormChange}
              placeholder="Optional context (max 1000 chars)"
            />
            {fieldErrors.description && (
              <span className="field-error">{fieldErrors.description}</span>
            )}
          </div>

          <div className="form-actions form-field-full">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Create Incident"}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn"
                onClick={resetForm}
                disabled={submitting}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="list-toolbar">
          <h2>All Incidents</h2>
          <div className="filters">
            <select
              name="status"
              aria-label="Filter by status"
              value={filters.status}
              onChange={handleFilterChange}
            >
              <option value="">All statuses</option>
              <option value="open">open</option>
              <option value="investigating">investigating</option>
              <option value="resolved">resolved</option>
            </select>

            <select
              name="severity"
              aria-label="Filter by severity"
              value={filters.severity}
              onChange={handleFilterChange}
            >
              <option value="">All severities</option>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
              <option value="critical">critical</option>
            </select>

            <select
              name="service"
              aria-label="Filter by service"
              value={filters.service}
              onChange={handleFilterChange}
            >
              <option value="">All services</option>
              {services.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setFilters(INITIAL_FILTERS);
                  setPage(1);
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <ErrorMessage
          message={actionError}
          onDismiss={() => setActionError("")}
        />

        {loading && <Spinner label="Loading incidents..." />}
        {!loading && error && <ErrorMessage message={error} onRetry={refetch} />}
        {!loading && !error && incidents.length === 0 && (
          <p className="empty-state">
            {hasActiveFilters
              ? "No incidents match the selected filters."
              : "No incidents found. Report one above."}
          </p>
        )}

        {!loading && !error && incidents.length > 0 && (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Service</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Reported By</th>
                    <th>Timestamps</th>
                    <th>Quick Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((inc) => (
                    <tr key={inc._id}>
                      <td>
                        <div className="cell-strong">{inc.title}</div>
                        {inc.description && (
                          <div className="cell-muted small-text">
                            {inc.description}
                          </div>
                        )}
                      </td>
                      <td>{inc.service?.name || "—"}</td>
                      <td>
                        <StatusBadge value={inc.severity} />
                      </td>
                      <td>
                        <StatusBadge value={inc.status} />
                      </td>
                      <td>{inc.reportedBy}</td>
                      <td className="small-text">
                        <div>
                          Created:{" "}
                          {new Date(inc.createdAt).toLocaleString()}
                        </div>
                        {inc.status === "resolved" && inc.resolvedAt && (
                          <div className="resolved-at">
                            Resolved:{" "}
                            {new Date(inc.resolvedAt).toLocaleString()}
                          </div>
                        )}
                      </td>
                      <td>
                        <select
                          aria-label={`Change status for ${inc.title}`}
                          value={inc.status}
                          disabled={statusUpdatingId === inc._id}
                          onChange={(e) =>
                            handleQuickStatusChange(inc._id, e.target.value)
                          }
                        >
                          <option value="open">open</option>
                          <option value="investigating">investigating</option>
                          <option value="resolved">resolved</option>
                        </select>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => startEdit(inc)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={deletingId === inc._id}
                            onClick={() => handleDelete(inc)}
                          >
                            {deletingId === inc._id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              onPageChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
