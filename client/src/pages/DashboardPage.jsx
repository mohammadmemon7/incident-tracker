import { Link } from "react-router-dom";
import { listDeployments } from "../api/deploymentsApi";
import { getIncidentStats, listIncidents } from "../api/incidentsApi";
import ErrorMessage from "../components/ErrorMessage";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import { useFetch } from "../hooks/useFetch";

const STATUS_KEYS = ["open", "investigating", "resolved"];
const SEVERITY_KEYS = ["low", "medium", "high", "critical"];

export default function DashboardPage() {
  const { data, loading, error, refetch } = useFetch(
    () =>
      Promise.all([
        getIncidentStats(),
        listIncidents({ page: 1, limit: 5 }),
        listDeployments({ page: 1, limit: 5 }),
      ]),
    []
  );

  if (loading) {
    return (
      <div className="page">
        <div className="page-header">
          <h1>Dashboard</h1>
        </div>
        <Spinner label="Loading dashboard..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="page-header">
          <h1>Dashboard</h1>
        </div>
        <ErrorMessage message={error} onRetry={refetch} />
      </div>
    );
  }

  const [stats, incidentsRes, deploymentsRes] = data || [];
  const byStatus = stats?.byStatus || {};
  const bySeverity = stats?.bySeverity || {};
  const recentIncidents = incidentsRes?.data || [];
  const recentDeployments = deploymentsRes?.data || [];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      <section className="card">
        <h2>Incidents by Status</h2>
        <div className="stats-grid">
          {STATUS_KEYS.map((key) => (
            <div key={key} className="stat-card">
              <StatusBadge value={key} />
              <div className="stat-value">{byStatus[key] ?? 0}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Incidents by Severity</h2>
        <div className="stats-grid">
          {SEVERITY_KEYS.map((key) => (
            <div key={key} className="stat-card">
              <StatusBadge value={key} />
              <div className="stat-value">{bySeverity[key] ?? 0}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="dashboard-columns">
        <section className="card">
          <div className="list-toolbar">
            <h2>Recent Incidents</h2>
            <Link to="/incidents" className="text-link">
              View all
            </Link>
          </div>

          {recentIncidents.length === 0 ? (
            <p className="empty-state">No incidents recorded yet.</p>
          ) : (
            <ul className="recent-list">
              {recentIncidents.map((inc) => (
                <li key={inc._id} className="recent-item">
                  <div className="recent-main">
                    <Link to="/incidents" className="recent-title">
                      {inc.title}
                    </Link>
                    <div className="cell-muted small-text">
                      {inc.service?.name || "Unknown service"} ·{" "}
                      {new Date(inc.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="recent-badges">
                    <StatusBadge value={inc.severity} />
                    <StatusBadge value={inc.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="list-toolbar">
            <h2>Recent Deployments</h2>
            <Link to="/deployments" className="text-link">
              View all
            </Link>
          </div>

          {recentDeployments.length === 0 ? (
            <p className="empty-state">No deployments recorded yet.</p>
          ) : (
            <ul className="recent-list">
              {recentDeployments.map((dep) => (
                <li key={dep._id} className="recent-item">
                  <div className="recent-main">
                    <div className="cell-strong">
                      {dep.service?.name || "Unknown service"}{" "}
                      <code>{dep.version}</code>
                    </div>
                    <div className="cell-muted small-text">
                      {dep.environment} · by {dep.deployedBy} ·{" "}
                      {new Date(dep.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="recent-badges">
                    <StatusBadge value={dep.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
