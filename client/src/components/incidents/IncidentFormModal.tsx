import { useEffect, useState, type FormEvent } from 'react';
import { createIncident, updateIncident } from '../../api/incidentApi';
import { extractApiError } from '../../api/axios';
import {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  type Incident,
  type IncidentPriority,
  type IncidentStatus,
} from '../../types';

interface IncidentFormModalProps {
  isOpen: boolean;
  incident?: Incident | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function IncidentFormModal({
  isOpen,
  incident,
  onClose,
  onSaved,
}: IncidentFormModalProps) {
  const isEditing = Boolean(incident);

  const [title, setTitle] = useState('');
  const [service, setService] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<IncidentPriority>('Medium');
  const [status, setStatus] = useState<IncidentStatus>('Open');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (incident) {
      setTitle(incident.title);
      setService(incident.service);
      setDescription(incident.description);
      setPriority(incident.priority);
      setStatus(incident.status);
    } else {
      setTitle('');
      setService('');
      setDescription('');
      setPriority('Medium');
      setStatus('Open');
    }
    setError(null);
  }, [isOpen, incident]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedTitle = title.trim();
    const trimmedService = service.trim();
    const trimmedDescription = description.trim();

    if (trimmedTitle.length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (trimmedService.length < 2) {
      setError('Affected service must be at least 2 characters.');
      return;
    }
    if (trimmedDescription.length < 5) {
      setError('Description must be at least 5 characters.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const payload = {
        title: trimmedTitle,
        service: trimmedService,
        description: trimmedDescription,
        priority,
        status,
      };

      if (incident) {
        await updateIncident(incident._id, payload);
      } else {
        await createIncident(payload);
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(
        extractApiError(
          err,
          isEditing ? 'Failed to update incident. Please try again.' : 'Failed to create incident. Please try again.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="incident-form-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="incident-form-title" className="text-lg font-semibold text-slate-900">
            {isEditing ? 'Edit Incident' : 'Create Incident'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="incident-title" className="mb-1.5 block text-sm font-medium text-slate-700">
              Title <span className="text-rose-600">*</span>
            </label>
            <input
              id="incident-title"
              name="title"
              type="text"
              required
              disabled={isSubmitting}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Payment API 500 error spike"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none disabled:bg-slate-100"
            />
          </div>

          <div>
            <label htmlFor="incident-service" className="mb-1.5 block text-sm font-medium text-slate-700">
              Affected service <span className="text-rose-600">*</span>
            </label>
            <input
              id="incident-service"
              name="service"
              type="text"
              required
              disabled={isSubmitting}
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="e.g., Auth Service, MongoDB Atlas, Billing API"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none disabled:bg-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="incident-priority" className="mb-1.5 block text-sm font-medium text-slate-700">
                Priority
              </label>
              <select
                id="incident-priority"
                name="priority"
                disabled={isSubmitting}
                value={priority}
                onChange={(e) => setPriority(e.target.value as IncidentPriority)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none disabled:bg-slate-100"
              >
                {INCIDENT_PRIORITIES.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="incident-status" className="mb-1.5 block text-sm font-medium text-slate-700">
                Status
              </label>
              <select
                id="incident-status"
                name="status"
                disabled={isSubmitting}
                value={status}
                onChange={(e) => setStatus(e.target.value as IncidentStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none disabled:bg-slate-100"
              >
                {INCIDENT_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="incident-description" className="mb-1.5 block text-sm font-medium text-slate-700">
              Description <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="incident-description"
              name="description"
              rows={4}
              required
              disabled={isSubmitting}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the symptoms, impact, and initial findings..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none disabled:bg-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? isEditing
                  ? 'Saving...'
                  : 'Creating...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
