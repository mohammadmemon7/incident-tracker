const BADGE_CLASSES = {
  // Service statuses
  operational: "badge badge-green",
  degraded: "badge badge-amber",
  down: "badge badge-red",
  // Incident statuses
  open: "badge badge-red",
  investigating: "badge badge-amber",
  resolved: "badge badge-green",
  // Severities
  low: "badge badge-gray",
  medium: "badge badge-blue",
  high: "badge badge-orange",
  critical: "badge badge-red",
  // Deployment statuses
  pending: "badge badge-blue",
  success: "badge badge-green",
  failed: "badge badge-red",
  rolled_back: "badge badge-amber",
};

export default function StatusBadge({ value }) {
  const className = BADGE_CLASSES[value] || "badge badge-gray";
  const label = String(value || "").replace(/_/g, " ");
  return <span className={className}>{label}</span>;
}
