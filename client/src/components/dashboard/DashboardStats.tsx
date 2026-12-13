import {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  type IncidentPriority,
  type IncidentStats,
  type IncidentStatus,
} from '../../types';

interface DashboardStatsProps {
  stats: IncidentStats | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

const priorityBarColors: Record<IncidentPriority, { bar: string; dot: string }> = {
  Low: { bar: 'bg-slate-400', dot: 'bg-slate-400' },
  Medium: { bar: 'bg-sky-500', dot: 'bg-sky-500' },
  High: { bar: 'bg-amber-500', dot: 'bg-amber-500' },
  Critical: { bar: 'bg-rose-600', dot: 'bg-rose-600' },
};

const statusBarColors: Record<IncidentStatus, { bar: string; dot: string }> = {
  Open: { bar: 'bg-rose-500', dot: 'bg-rose-500' },
  'In Progress': { bar: 'bg-amber-500', dot: 'bg-amber-500' },
  Resolved: { bar: 'bg-emerald-500', dot: 'bg-emerald-500' },
};

export default function DashboardStats({
  stats,
  isLoading,
  error,
  onRetry,
}: DashboardStatsProps) {
  if (isLoading) {
    return (
      <section aria-label="Loading dashboard statistics" aria-busy="true" className="space-y-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="h-3.5 w-20 animate-pulse rounded bg-slate-200" />
              <div className="mt-3 h-7 w-12 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
          <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section
        aria-label="Dashboard statistics error"
        className="flex flex-col items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 sm:flex-row"
      >
        <p role="alert" className="text-sm font-medium text-rose-800">
          {error}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-rose-800"
        >
          Retry stats
        </button>
      </section>
    );
  }

  if (!stats) return null;

  const cards = [
    {
      label: 'Total Incidents',
      value: stats.total,
      accent: 'text-slate-900',
      border: 'border-slate-200',
    },
    {
      label: 'Open',
      value: stats.open,
      accent: 'text-rose-700',
      border: 'border-rose-200/80',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      accent: 'text-amber-700',
      border: 'border-amber-200/80',
    },
    {
      label: 'Resolved',
      value: stats.resolved,
      accent: 'text-emerald-700',
      border: 'border-emerald-200/80',
    },
    {
      label: 'Critical',
      value: stats.critical,
      accent: 'text-rose-700',
      border: 'border-rose-300',
    },
  ];

  const getPercentage = (count: number) =>
    stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;

  return (
    <section aria-label="Incident statistics" className="space-y-4">
      {/* Five Summary Statistic Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <div
            key={card.label}
            className={`rounded-xl border ${card.border} bg-white p-4 shadow-xs`}
          >
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.accent}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Priority & Status Distribution Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Priority Distribution */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Priority Distribution</h2>
            <span className="text-xs text-slate-500">{stats.total} total</span>
          </div>

          {stats.total === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No incidents recorded yet. Priority breakdown will appear once you create an incident.
            </p>
          ) : (
            <>
              <div
                role="img"
                aria-label={`Priority distribution: ${INCIDENT_PRIORITIES.map(
                  (p) => `${p} ${stats.byPriority[p]}`
                ).join(', ')}`}
                className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
              >
                {INCIDENT_PRIORITIES.map((priority) => {
                  const count = stats.byPriority[priority];
                  if (count === 0) return null;
                  const widthPct = (count / stats.total) * 100;
                  return (
                    <div
                      key={priority}
                      style={{ width: `${widthPct}%` }}
                      title={`${priority}: ${count} (${getPercentage(count)}%)`}
                      className={`${priorityBarColors[priority].bar}`}
                    />
                  );
                })}
              </div>

              <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label="Priority legend">
                {INCIDENT_PRIORITIES.map((priority) => {
                  const count = stats.byPriority[priority];
                  return (
                    <li
                      key={priority}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs"
                    >
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 rounded-full ${priorityBarColors[priority].dot}`}
                        />
                        {priority}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {count}
                        <span className="ml-1 font-normal text-slate-400">
                          ({getPercentage(count)}%)
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {/* Status Distribution */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Status Distribution</h2>
            <span className="text-xs text-slate-500">{stats.total} total</span>
          </div>

          {stats.total === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No incidents recorded yet. Status breakdown will appear once you create an incident.
            </p>
          ) : (
            <>
              <div
                role="img"
                aria-label={`Status distribution: ${INCIDENT_STATUSES.map(
                  (s) => `${s} ${stats.byStatus[s]}`
                ).join(', ')}`}
                className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
              >
                {INCIDENT_STATUSES.map((status) => {
                  const count = stats.byStatus[status];
                  if (count === 0) return null;
                  const widthPct = (count / stats.total) * 100;
                  return (
                    <div
                      key={status}
                      style={{ width: `${widthPct}%` }}
                      title={`${status}: ${count} (${getPercentage(count)}%)`}
                      className={`${statusBarColors[status].bar}`}
                    />
                  );
                })}
              </div>

              <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3" aria-label="Status legend">
                {INCIDENT_STATUSES.map((status) => {
                  const count = stats.byStatus[status];
                  return (
                    <li
                      key={status}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs"
                    >
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 rounded-full ${statusBarColors[status].dot}`}
                        />
                        {status}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {count}
                        <span className="ml-1 font-normal text-slate-400">
                          ({getPercentage(count)}%)
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
