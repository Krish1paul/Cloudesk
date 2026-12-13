import { useEffect, useState } from 'react';
import { deleteIncident } from '../../api/incidentApi';
import { extractApiError } from '../../api/axios';
import type { Incident } from '../../types';

interface DeleteConfirmModalProps {
  incident: Incident | null;
  onClose: () => void;
  onDeleted: () => void;
}

export default function DeleteConfirmModal({
  incident,
  onClose,
  onDeleted,
}: DeleteConfirmModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!incident) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [incident, isDeleting, onClose]);

  if (!incident) return null;

  const handleConfirm = async () => {
    if (isDeleting) return;
    setError(null);
    setIsDeleting(true);

    try {
      await deleteIncident(incident._id);
      onDeleted();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete incident. Please try again.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 id="delete-confirm-title" className="text-lg font-semibold text-slate-900">
          Delete incident?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Are you sure you want to permanently delete{' '}
          <span className="font-medium text-slate-900">&ldquo;{incident.title}&rdquo;</span>? This
          action cannot be undone.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? 'Deleting...' : 'Delete Incident'}
          </button>
        </div>
      </div>
    </div>
  );
}
