import type { LeadPriority, LeadStatus } from "../lib/types";

export function PriorityBadge({ priority }: { priority: LeadPriority }) {
  return <span className={`priority-badge priority-${priority.toLowerCase()}`}><i />{priority}</span>;
}

export function StatusBadge({ status }: { status: LeadStatus }) {
  return <span className={`status-badge status-${status.toLowerCase()}`}>{status}</span>;
}
