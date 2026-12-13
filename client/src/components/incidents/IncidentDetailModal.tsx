import { useEffect, useState } from 'react';
import { fetchIncidentById } from '../../api/incidentApi';
import { extractApiError } from '../../api/axios';
import { PriorityBadge, StatusBadge } from '../common/IncidentBadges';
import CommentSection from './CommentSection';
import type { Incident } from '../../types';

interface IncidentDetailModalProps {
  incidentId: string | null;
  onClose: () => void;
  onEdit: (incident: Incident) => void;
  onDelete: (incident: Incident) => void;
}

export default function IncidentDetailModal({
  incidentId,
  onClose,
  onEdit,
  onDelete,
}: IncidentDetailModalProps) {
  const [incident, setIncident] = useState<Incident | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!incidentId) {
      setIncident(null);
      setError(null);
      return;
    }

    let isMounted = true;
    const loadIncident = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchIncidentById(incidentId);
        if (isMounted) {
          setIncident(data.incident);
        }
      } catch (err) {
        if (isMounted) {
          setError(extractApiError(err, 'Failed to load incident details.'));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadIncident();
    return () => {
      isMounted = false;
    };
  }, [incidentId]);

  useEffect(() => {
    if (!incidentId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [incidentId, onClose]);

  if (!incidentId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="incident-detail-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="incident-detail-title" className="text-lg font-semibold text-slate-900">
            Incident Details
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          {loading && (
            <div className="space-y-3 py-4">
              <div className="h-6 w-2/3 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-slate-100" />
              <div className="h-20 w-full animate-pulse rounded bg-slate-100" />
            </div>
          )}

          {!loading && error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          {!loading && incident && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-semibold text-slate-900">{incident.title}</h3>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={incident.priority} />
                  <StatusBadge status={incident.status} />
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    Service: {incident.service}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="mb-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Description
                </h4>
                <p className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                  {incident.description}
                </p>
              </div>

              <dl className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 text-xs text-slate-500 sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-slate-700">Created</dt>
                  <dd className="mt-0.5">{new Date(incident.createdAt).toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-700">Last updated</dt>
                  <dd className="mt-0.5">{new Date(incident.updatedAt).toLocaleString()}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onDelete(incident);
                  }}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(incident);
                  }}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
                >
                  Edit Incident
                </button>
              </div>

              <CommentSection incidentId={incident._id} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
