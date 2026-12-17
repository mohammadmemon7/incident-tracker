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
};

export default function StatusBadge({ value }) {
  const className = BADGE_CLASSES[value] || "badge badge-gray";
  return <span className={className}>{value}</span>;
}
