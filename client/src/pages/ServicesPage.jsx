import { useState } from "react";
import {
  createService,
  deleteService,
  listServices,
  updateService,
} from "../api/servicesApi";
import ErrorMessage from "../components/ErrorMessage";
import Pagination from "../components/Pagination";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import { useFetch } from "../hooks/useFetch";

const INITIAL_FORM = {
  name: "",
  owner: "",
  environment: "production",
  status: "operational",
  description: "",
};

export default function ServicesPage() {
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const { data, loading, error, refetch } = useFetch(
    () => listServices({ page, limit: 10 }),
    [page]
  );

  function resetForm() {
    setForm(INITIAL_FORM);
    setEditingId(null);
    setFieldErrors({});
    setFormError("");
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validateClient() {
    const errs = {};
    if (!form.name.trim()) {
      errs.name = "Service name is required.";
    }
    if (!form.owner.trim()) {
      errs.owner = "Service owner is required.";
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
        name: form.name.trim(),
        owner: form.owner.trim(),
        environment: form.environment,
        status: form.status,
        description: form.description,
      };

      if (editingId) {
        await updateService(editingId, payload);
      } else {
        await createService(payload);
        setPage(1);
      }

      resetForm();
      refetch();
    } catch (err) {
      if (err.errors) {
        setFieldErrors(err.errors);
      }
      setFormError(err.message || "Failed to save service.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(service) {
    setEditingId(service._id);
    setForm({
      name: service.name || "",
      owner: service.owner || "",
      environment: service.environment || "production",
      status: service.status || "operational",
      description: service.description || "",
    });
    setFieldErrors({});
    setFormError("");
    setActionError("");
  }

  async function handleDelete(service) {
    if (!window.confirm(`Delete service "${service.name}"?`)) {
      return;
    }

    setActionError("");
    setDeletingId(service._id);

    try {
      await deleteService(service._id);
      if (editingId === service._id) {
        resetForm();
      }
      if (data?.data?.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        refetch();
      }
    } catch (err) {
      setActionError(err.message || "Failed to delete service.");
    } finally {
      setDeletingId(null);
    }
  }

  const services = data?.data || [];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Services</h1>
      </div>

      <section className="card">
        <h2>{editingId ? "Edit Service" : "Add Service"}</h2>
        <ErrorMessage
          message={formError}
          onDismiss={() => setFormError("")}
        />

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="svc-name">Name *</label>
            <input
              id="svc-name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Auth API"
            />
            {fieldErrors.name && (
              <span className="field-error">{fieldErrors.name}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="svc-owner">Owner *</label>
            <input
              id="svc-owner"
              name="owner"
              value={form.owner}
              onChange={handleChange}
              placeholder="e.g. Platform Team"
            />
            {fieldErrors.owner && (
              <span className="field-error">{fieldErrors.owner}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="svc-env">Environment</label>
            <select
              id="svc-env"
              name="environment"
              value={form.environment}
              onChange={handleChange}
            >
              <option value="development">development</option>
              <option value="staging">staging</option>
              <option value="production">production</option>
            </select>
            {fieldErrors.environment && (
              <span className="field-error">{fieldErrors.environment}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="svc-status">Status</label>
            <select
              id="svc-status"
              name="status"
              value={form.status}
              onChange={handleChange}
            >
              <option value="operational">operational</option>
              <option value="degraded">degraded</option>
              <option value="down">down</option>
            </select>
            {fieldErrors.status && (
              <span className="field-error">{fieldErrors.status}</span>
            )}
          </div>

          <div className="form-field form-field-full">
            <label htmlFor="svc-desc">Description</label>
            <textarea
              id="svc-desc"
              name="description"
              rows={2}
              value={form.description}
              onChange={handleChange}
              placeholder="Optional description (max 300 chars)"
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
                  : "Create Service"}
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
        <h2>All Services</h2>
        <ErrorMessage
          message={actionError}
          onDismiss={() => setActionError("")}
        />

        {loading && <Spinner label="Loading services..." />}
        {!loading && error && <ErrorMessage message={error} onRetry={refetch} />}
        {!loading && !error && services.length === 0 && (
          <p className="empty-state">No services found. Create one above.</p>
        )}

        {!loading && !error && services.length > 0 && (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Owner</th>
                    <th>Environment</th>
                    <th>Status</th>
                    <th>Description</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((svc) => (
                    <tr key={svc._id}>
                      <td className="cell-strong">{svc.name}</td>
                      <td>{svc.owner}</td>
                      <td>{svc.environment}</td>
                      <td>
                        <StatusBadge value={svc.status} />
                      </td>
                      <td className="cell-muted">{svc.description || "—"}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => startEdit(svc)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={deletingId === svc._id}
                            onClick={() => handleDelete(svc)}
                          >
                            {deletingId === svc._id ? "Deleting..." : "Delete"}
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
