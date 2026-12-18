import { useState } from "react";
import {
  createDeployment,
  deleteDeployment,
  listDeployments,
} from "../api/deploymentsApi";
import { listServices } from "../api/servicesApi";
import ErrorMessage from "../components/ErrorMessage";
import Pagination from "../components/Pagination";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import { useFetch } from "../hooks/useFetch";

const INITIAL_FORM = {
  service: "",
  version: "",
  environment: "production",
  status: "pending",
  deployedBy: "",
  notes: "",
};

export default function DeploymentsPage() {
  const [page, setPage] = useState(1);
  const [serviceFilter, setServiceFilter] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const {
    data: servicesData,
    loading: servicesLoading,
    error: servicesError,
  } = useFetch(() => listServices({ page: 1, limit: 50 }), []);

  const { data, loading, error, refetch } = useFetch(
    () => listDeployments({ service: serviceFilter, page, limit: 10 }),
    [serviceFilter, page]
  );

  const services = servicesData?.data || [];
  const deployments = data?.data || [];

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validateClient() {
    const errs = {};
    if (!form.service) {
      errs.service = "Service is required.";
    }
    if (!form.version.trim()) {
      errs.version = "Deployment version is required.";
    }
    if (!form.environment) {
      errs.environment = "Environment is required.";
    }
    if (!form.deployedBy.trim()) {
      errs.deployedBy = "Deployer is required.";
    }
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});

    try {
      await createDeployment({
        service: form.service,
        version: form.version.trim(),
        environment: form.environment,
        status: form.status,
        deployedBy: form.deployedBy.trim(),
        notes: form.notes,
      });

      setForm(INITIAL_FORM);
      setPage(1);
      refetch();
    } catch (err) {
      if (err.errors) {
        setFieldErrors(err.errors);
      }
      setFormError(err.message || "Failed to create deployment.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(deployment) {
    if (!window.confirm(`Delete deployment "${deployment.version}"?`)) {
      return;
    }

    setActionError("");
    setDeletingId(deployment._id);

    try {
      await deleteDeployment(deployment._id);
      if (deployments.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        refetch();
      }
    } catch (err) {
      setActionError(err.message || "Failed to delete deployment.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Deployments</h1>
      </div>

      <section className="card">
        <h2>Record Deployment</h2>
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
            <label htmlFor="dep-service">Service *</label>
            <select
              id="dep-service"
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
            <label htmlFor="dep-version">Version *</label>
            <input
              id="dep-version"
              name="version"
              value={form.version}
              onChange={handleFormChange}
              placeholder="e.g. v1.4.2"
            />
            {fieldErrors.version && (
              <span className="field-error">{fieldErrors.version}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="dep-env">Environment *</label>
            <select
              id="dep-env"
              name="environment"
              value={form.environment}
              onChange={handleFormChange}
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
            <label htmlFor="dep-status">Status</label>
            <select
              id="dep-status"
              name="status"
              value={form.status}
              onChange={handleFormChange}
            >
              <option value="pending">pending</option>
              <option value="success">success</option>
              <option value="failed">failed</option>
              <option value="rolled_back">rolled_back</option>
            </select>
            {fieldErrors.status && (
              <span className="field-error">{fieldErrors.status}</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="dep-by">Deployed By *</label>
            <input
              id="dep-by"
              name="deployedBy"
              value={form.deployedBy}
              onChange={handleFormChange}
              placeholder="e.g. ci-bot"
            />
            {fieldErrors.deployedBy && (
              <span className="field-error">{fieldErrors.deployedBy}</span>
            )}
          </div>

          <div className="form-field form-field-full">
            <label htmlFor="dep-notes">Notes</label>
            <textarea
              id="dep-notes"
              name="notes"
              rows={2}
              value={form.notes}
              onChange={handleFormChange}
              placeholder="Optional release notes (max 500 chars)"
            />
            {fieldErrors.notes && (
              <span className="field-error">{fieldErrors.notes}</span>
            )}
          </div>

          <div className="form-actions form-field-full">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Saving..." : "Record Deployment"}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="list-toolbar">
          <h2>All Deployments</h2>
          <div className="filters">
            <select
              aria-label="Filter deployments by service"
              value={serviceFilter}
              onChange={(e) => {
                setServiceFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All services</option>
              {services.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name}
                </option>
              ))}
            </select>

            {serviceFilter && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setServiceFilter("");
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

        {loading && <Spinner label="Loading deployments..." />}
        {!loading && error && <ErrorMessage message={error} onRetry={refetch} />}
        {!loading && !error && deployments.length === 0 && (
          <p className="empty-state">
            {serviceFilter
              ? "No deployments match the selected service."
              : "No deployments found. Record one above."}
          </p>
        )}

        {!loading && !error && deployments.length > 0 && (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Version</th>
                    <th>Environment</th>
                    <th>Status</th>
                    <th>Deployed By</th>
                    <th>Notes</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deployments.map((dep) => (
                    <tr key={dep._id}>
                      <td className="cell-strong">
                        {dep.service?.name || "—"}
                      </td>
                      <td>
                        <code>{dep.version}</code>
                      </td>
                      <td>{dep.environment}</td>
                      <td>
                        <StatusBadge value={dep.status} />
                      </td>
                      <td>{dep.deployedBy}</td>
                      <td className="cell-muted">{dep.notes || "—"}</td>
                      <td className="small-text">
                        {new Date(dep.createdAt).toLocaleString()}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={deletingId === dep._id}
                            onClick={() => handleDelete(dep)}
                          >
                            {deletingId === dep._id ? "Deleting..." : "Delete"}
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
