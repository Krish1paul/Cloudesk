import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchIncidents, fetchIncidentStats } from '../api/incidentApi';
import { extractApiError } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, StatusBadge } from '../components/common/IncidentBadges';
import DashboardStats from '../components/dashboard/DashboardStats';
import IncidentFormModal from '../components/incidents/IncidentFormModal';
import IncidentDetailModal from '../components/incidents/IncidentDetailModal';
import DeleteConfirmModal from '../components/incidents/DeleteConfirmModal';
import {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  type Incident,
  type IncidentPagination,
  type IncidentPriority,
  type IncidentStats,
  type IncidentStatus,
} from '../types';

const DEFAULT_PAGINATION: IncidentPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Filter, search, and pagination state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<IncidentPriority | ''>('');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | ''>('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Data fetching state
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [pagination, setPagination] = useState<IncidentPagination>(DEFAULT_PAGINATION);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dashboard statistics state
  const [stats, setStats] = useState<IncidentStats | null>(null);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [viewingIncidentId, setViewingIncidentId] = useState<string | null>(null);
  const [deletingIncident, setDeletingIncident] = useState<Incident | null>(null);

  // Debounce search input by 300ms and reset to page 1 when search changes
  useEffect(() => {
    if (searchInput === debouncedSearch) return;

    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const loadIncidents = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await fetchIncidents({
        search: debouncedSearch,
        priority: priorityFilter,
        status: statusFilter,
        page,
        limit,
      });
      setIncidents(data.incidents);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load incidents. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, priorityFilter, statusFilter, page, limit]);

  const loadStats = useCallback(async () => {
    setIsStatsLoading(true);
    setStatsError(null);
    try {
      const data = await fetchIncidentStats();
      setStats(data.stats);
    } catch (err) {
      setStatsError(extractApiError(err, 'Failed to load dashboard statistics.'));
    } finally {
      setIsStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handlePriorityChange = (value: IncidentPriority | '') => {
    setPriorityFilter(value);
    setPage(1);
  };

  const handleStatusChange = (value: IncidentStatus | '') => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleLimitChange = (value: number) => {
    setLimit(value);
    setPage(1);
  };

  const hasActiveFilters = Boolean(searchInput.trim() || priorityFilter || statusFilter);

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setPriorityFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const handleOpenCreate = () => {
    setEditingIncident(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (incident: Incident) => {
    setEditingIncident(incident);
    setIsFormOpen(true);
  };

  const handleIncidentSaved = () => {
    loadIncidents();
    loadStats();
  };

  const handleIncidentDeleted = () => {
    if (incidents.length === 1 && page > 1) {
      setPage((prev) => prev - 1);
    } else {
      loadIncidents();
    }
    loadStats();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
              CD
            </div>
            <div>
              <span className="text-base font-semibold tracking-tight text-slate-900">
                CloudDesk
              </span>
              <span className="ml-2 hidden rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 sm:inline-block">
                Incident Management
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-900">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {/* Header & Primary Action */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Welcome back, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Track, search, and resolve your cloud infrastructure incidents.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800"
          >
            + Create Incident
          </button>
        </div>

        {/* Dashboard Statistics */}
        <DashboardStats
          stats={stats}
          isLoading={isStatsLoading}
          error={statsError}
          onRetry={loadStats}
        />

        {/* Search & Filter Toolbar */}
        <section
          aria-label="Search and filter incidents"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <label htmlFor="incident-search" className="sr-only">
                Search incidents by title or description
              </label>
              <input
                id="incident-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by title or description..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="filter-priority" className="sr-only">
                Filter by priority
              </label>
              <select
                id="filter-priority"
                value={priorityFilter}
                onChange={(e) => handlePriorityChange(e.target.value as IncidentPriority | '')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
              >
                <option value="">All priorities</option>
                {INCIDENT_PRIORITIES.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="filter-status" className="sr-only">
                Filter by status
              </label>
              <select
                id="filter-status"
                value={statusFilter}
                onChange={(e) => handleStatusChange(e.target.value as IncidentStatus | '')}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
              >
                <option value="">All statuses</option>
                {INCIDENT_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center md:col-span-2">
              <button
                type="button"
                onClick={handleClearFilters}
                disabled={!hasActiveFilters}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Clear filters
              </button>
            </div>
          </div>
        </section>

        {/* Incident Table Card */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          {/* Error State */}
          {!isLoading && error && (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <p role="alert" className="text-sm font-medium text-rose-700">
                {error}
              </p>
              <button
                type="button"
                onClick={loadIncidents}
                className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading Skeleton */}
          {isLoading && (
            <div className="divide-y divide-slate-200" aria-busy="true" aria-label="Loading incidents">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div className="w-1/3 space-y-2">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                  </div>
                  <div className="h-5 w-16 animate-pulse rounded-full bg-slate-100" />
                  <div className="h-5 w-20 animate-pulse rounded-full bg-slate-100" />
                  <div className="hidden h-4 w-24 animate-pulse rounded bg-slate-100 sm:block" />
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !error && incidents.length === 0 && (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <h2 className="text-base font-semibold text-slate-900">
                {hasActiveFilters ? 'No matching incidents' : 'No incidents yet'}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                {hasActiveFilters
                  ? 'Try adjusting your search query or clearing the active filters.'
                  : 'Create your first cloud incident to start tracking issues and resolution progress.'}
              </p>
              <div className="mt-5">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    Clear filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
                  >
                    + Create Incident
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Data Table */}
          {!isLoading && !error && incidents.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    <tr>
                      <th scope="col" className="px-6 py-3.5">
                        Title
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Service
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Priority
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Status
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Created
                      </th>
                      <th scope="col" className="px-6 py-3.5 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {incidents.map((incident) => (
                      <tr key={incident._id} className="transition hover:bg-slate-50/80">
                        <td className="max-w-xs px-6 py-4">
                          <button
                            type="button"
                            onClick={() => setViewingIncidentId(incident._id)}
                            className="text-left font-medium text-slate-900 hover:underline"
                          >
                            {incident.title}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                          {incident.service}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <PriorityBadge priority={incident.priority} />
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <StatusBadge status={incident.status} />
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                          {new Date(incident.createdAt).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setViewingIncidentId(incident._id)}
                              className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(incident)}
                              className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingIncident(incident)}
                              className="rounded-md px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <span>
                    Page <span className="font-semibold text-slate-900">{pagination.page}</span> of{' '}
                    <span className="font-semibold text-slate-900">
                      {Math.max(pagination.totalPages, 1)}
                    </span>{' '}
                    ({pagination.total} total)
                  </span>

                  <label htmlFor="page-size" className="sr-only">
                    Rows per page
                  </label>
                  <select
                    id="page-size"
                    value={limit}
                    onChange={(e) => handleLimitChange(Number(e.target.value))}
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 focus:border-slate-900 focus:outline-none"
                  >
                    <option value={5}>5 / page</option>
                    <option value={10}>10 / page</option>
                    <option value={20}>20 / page</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
                    disabled={!pagination.hasPrevPage}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={!pagination.hasNextPage}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {/* Modals */}
      <IncidentFormModal
        isOpen={isFormOpen}
        incident={editingIncident}
        onClose={() => setIsFormOpen(false)}
        onSaved={handleIncidentSaved}
      />

      <IncidentDetailModal
        incidentId={viewingIncidentId}
        onClose={() => setViewingIncidentId(null)}
        onEdit={handleOpenEdit}
        onDelete={(incident) => setDeletingIncident(incident)}
      />

      <DeleteConfirmModal
        incident={deletingIncident}
        onClose={() => setDeletingIncident(null)}
        onDeleted={handleIncidentDeleted}
      />
    </div>
  );
}
