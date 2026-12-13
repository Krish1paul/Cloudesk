import type { IncidentPriority, IncidentStatus } from '../../types';

const priorityStyles: Record<IncidentPriority, string> = {
  Low: 'bg-slate-100 text-slate-700 ring-slate-200',
  Medium: 'bg-sky-50 text-sky-700 ring-sky-200',
  High: 'bg-amber-50 text-amber-800 ring-amber-200',
  Critical: 'bg-rose-50 text-rose-700 ring-rose-200',
};

const statusStyles: Record<IncidentStatus, string> = {
  Open: 'bg-rose-50 text-rose-700 ring-rose-200',
  'In Progress': 'bg-amber-50 text-amber-800 ring-amber-200',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export function PriorityBadge({ priority }: { priority: IncidentPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${priorityStyles[priority]}`}
    >
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: IncidentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyles[status]}`}
    >
      {status}
    </span>
  );
}
