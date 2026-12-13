import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createComment, deleteComment, fetchComments } from '../../api/commentApi';
import { extractApiError } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import type { Comment } from '../../types';

const MAX_COMMENT_LENGTH = 1000;

interface CommentSectionProps {
  incidentId: string;
}

export default function CommentSection({ incidentId }: CommentSectionProps) {
  const { user } = useAuth();

  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [content, setContent] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadComments = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchComments(incidentId);
      setComments(data.comments);
    } catch (err) {
      setLoadError(extractApiError(err, 'Failed to load comments.'));
    } finally {
      setIsLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmed = content.trim();
    if (!trimmed) {
      setFormError('Comment content is required.');
      return;
    }

    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setFormError(`Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      await createComment(incidentId, { content: trimmed });
      setContent('');
      await loadComments();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to post comment. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (deletingId) return;
    setFormError(null);
    setDeletingId(commentId);

    try {
      await deleteComment(incidentId, commentId);
      await loadComments();
    } catch (err) {
      setFormError(extractApiError(err, 'Failed to delete comment. Please try again.'));
    } finally {
      setDeletingId(null);
    }
  };

  const charCount = content.length;
  const isOverLimit = charCount > MAX_COMMENT_LENGTH;

  return (
    <section aria-label="Incident comments" className="border-t border-slate-200 pt-5">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Comments ({comments.length})
        </h4>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-2.5 py-2" aria-busy="true">
          <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
        </div>
      )}

      {/* Load Error */}
      {!isLoading && loadError && (
        <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          <span role="alert">{loadError}</span>
          <button
            type="button"
            onClick={loadComments}
            className="ml-3 rounded-md bg-rose-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty Thread */}
      {!isLoading && !loadError && comments.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4 text-center text-sm text-slate-500">
          No comments yet. Add an investigation note or status update below.
        </p>
      )}

      {/* Comment List */}
      {!isLoading && !loadError && comments.length > 0 && (
        <ul className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
          {comments.map((comment) => {
            const isAuthor = Boolean(user?.id && comment.author?._id === user.id);
            const isDeletingThis = deletingId === comment._id;

            return (
              <li
                key={comment._id}
                className="rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-slate-900">
                      {comment.author?.name || 'Unknown user'}
                    </span>
                    <span className="ml-2 text-xs text-slate-400">
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {isAuthor && (
                    <button
                      type="button"
                      onClick={() => handleDelete(comment._id)}
                      disabled={Boolean(deletingId)}
                      className="shrink-0 rounded px-2 py-0.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isDeletingThis ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                </div>

                <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-slate-700">
                  {comment.content}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {/* Add Comment Form */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-2.5" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800"
          >
            {formError}
          </div>
        )}

        <div>
          <label htmlFor="new-comment-content" className="sr-only">
            Add a comment
          </label>
          <textarea
            id="new-comment-content"
            name="content"
            rows={2}
            disabled={isSubmitting}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Write a comment or triage update..."
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:outline-none disabled:bg-slate-100 ${
              isOverLimit
                ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-500/15'
                : 'border-slate-300 focus:border-slate-900 focus:ring-slate-900/10'
            }`}
          />
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className={isOverLimit ? 'font-medium text-rose-600' : 'text-slate-400'}>
              {charCount} / {MAX_COMMENT_LENGTH}
            </span>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Posting...' : 'Add Comment'}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
