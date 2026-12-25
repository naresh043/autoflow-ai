import { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  CalendarClock,
  CheckSquare,
  Mail,
  Bell,
  ExternalLink,
  Save,
} from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { formatEventDate, formatReminder, formatShortDate, getCategoryMeta } from '../lib/utils';

export default function EmailDetailModal({ emailId, onClose }) {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [savingDraft, setSavingDraft] = useState(false);

  useEffect(() => {
    if (!emailId) return;
    setLoading(true);
    api
      .get(`/api/gmail/messages/${emailId}`)
      .then((res) => {
        setData(res);
        setDraft(res.email?.draftReply || '');
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [emailId, showToast]);

  if (!emailId) return null;

  const email = data?.email;
  const linkedEvent = data?.linkedEvent;
  const linkedTask = data?.linkedTask;
  const meta = email ? getCategoryMeta(email.category) : null;

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      const res = await api.post(`/api/gmail/messages/${emailId}/draft`, { body: draft });
      showToast(res.note || 'Draft saved');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingDraft(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Email summary details"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-surface-container border border-outline shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 px-5 py-4 bg-surface-container border-b border-outline">
          <div className="min-w-0">
            {meta && (
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium mb-1.5 ${meta.className}`}>
                {meta.label}
              </span>
            )}
            <h2 className="font-headline font-semibold text-lg text-on-surface-container leading-snug">
              {loading ? 'Loading email...' : email?.subject}
            </h2>
            {email && (
              <p className="text-xs text-on-surface-variant mt-0.5 truncate">
                {email.fromName} &lt;{email.fromEmail}&gt; · {formatShortDate(email.receivedAt)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-outline text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-on-surface-variant">Loading AI summary...</div>
          ) : (
            <>
              {/* AI Summary */}
              <section className="rounded-md bg-surface border border-primary/30 p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-primary-tint font-label font-semibold text-sm">
                    <Sparkles className="w-4 h-4" />
                    AI Summary
                  </div>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    Confidence {(Number(email.confidence || 0) * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="text-sm text-on-surface leading-relaxed">{email.summary}</p>
              </section>

              {/* Linked Automated Actions */}
              {(linkedEvent || linkedTask) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {linkedEvent && (
                    <div className="rounded-md bg-surface border border-outline p-3.5 flex flex-col gap-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-primary-tint">
                        <CalendarClock className="w-3.5 h-3.5" />
                        Auto-Scheduled Event
                      </div>
                      <p className="text-sm font-medium text-on-surface leading-snug">{linkedEvent.title}</p>
                      <p className="text-xs text-on-surface-variant">{formatEventDate(linkedEvent.startTime)}</p>
                      {linkedEvent.reminders?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {linkedEvent.reminders.map((r, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary-tint text-[10px]"
                            >
                              <Bell className="w-2.5 h-2.5" />
                              {formatReminder(r)}
                            </span>
                          ))}
                        </div>
                      )}
                      {linkedEvent.location?.startsWith('http') && (
                        <a
                          href={linkedEvent.location}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary-hover mt-1"
                        >
                          Join meeting link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                  {linkedTask && (
                    <div className="rounded-md bg-surface border border-outline p-3.5 flex flex-col gap-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-warning">
                        <CheckSquare className="w-3.5 h-3.5" />
                        Added to To-Do List
                      </div>
                      <p className="text-sm font-medium text-on-surface leading-snug">{linkedTask.title}</p>
                      <p className="text-xs text-on-surface-variant">
                        Priority: <span className="capitalize text-on-surface">{linkedTask.priority}</span> · Due{' '}
                        {formatShortDate(linkedTask.dueDate)}
                      </p>
                      <span
                        className={`inline-flex w-fit px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          linkedTask.completed
                            ? 'bg-success/15 text-success'
                            : 'bg-warning/15 text-warning'
                        }`}
                      >
                        {linkedTask.completed ? 'Completed' : 'Pending'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Original Email */}
              <section>
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-on-surface-variant mb-2">
                  <Mail className="w-3.5 h-3.5" /> Original Message
                </h3>
                <div className="rounded-md bg-surface border border-outline p-4 text-sm text-on-surface/90 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                  {email.body || email.snippet}
                </div>
              </section>

              {/* Draft Reply */}
              {email.draftReply !== null && (
                <section className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                      AI Draft Reply (Safe Draft Mode)
                    </h3>
                  </div>
                  <textarea
                    rows={5}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="w-full rounded border border-outline bg-surface p-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      disabled={savingDraft}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary hover:bg-primary-hover text-on-primary font-label font-semibold text-sm transition-colors disabled:opacity-60"
                    >
                      <Save className="w-4 h-4" />
                      {savingDraft ? 'Saving...' : 'Save Draft'}
                    </button>
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
