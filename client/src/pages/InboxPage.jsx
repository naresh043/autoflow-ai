import { useCallback, useEffect, useState } from 'react';
import { Search, Sparkles, CalendarClock, CheckSquare } from 'lucide-react';
import AppShell from '../components/AppShell';
import EmailDetailModal from '../components/EmailDetailModal';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatRelativeTime, getCategoryMeta } from '../lib/utils';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'interview', label: 'Interviews' },
  { id: 'action_task', label: 'Action Tasks' },
  { id: 'urgent', label: 'Urgent' },
  { id: 'newsletter', label: 'Digests' },
];

export default function InboxPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const loadEmails = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (category !== 'all') params.set('category', category);
      if (query.trim()) params.set('q', query.trim());
      const res = await api.get(`/api/gmail/recent?${params.toString()}`);
      setItems(res.items || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [category, query, showToast]);

  useEffect(() => {
    loadEmails();
  }, [loadEmails]);

  return (
    <AppShell
      title="Inbox & AI Summaries"
      subtitle="Every incoming Gmail message is automatically summarized, classified, and routed."
      onAfterSync={loadEmails}
    >
      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-label font-medium transition-colors border ${
                category === c.id
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container text-on-surface-variant border-outline hover:text-on-surface hover:border-primary/40'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter summaries..."
            className="w-full rounded border border-outline bg-surface-container pl-9 pr-3 py-2 text-xs text-on-surface placeholder-on-surface-variant focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Email Summary Cards */}
      <div className="flex flex-col gap-3">
        {loading ? (
          <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
            Loading processed emails...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
            No matching emails found. Click <strong>Sync Inbox</strong> to pull new messages.
          </div>
        ) : (
          items.map((email) => {
            const meta = getCategoryMeta(email.category);
            return (
              <button
                key={email.id}
                type="button"
                onClick={() => setSelectedId(email.id)}
                className="w-full text-left rounded-md bg-surface-container border border-outline hover:border-primary/50 p-4 sm:p-5 flex flex-col gap-2.5 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${meta.className}`}>
                        {meta.label}
                      </span>
                      <span className="font-label text-xs font-semibold text-on-surface">
                        {email.fromName}
                      </span>
                      <span className="text-[11px] text-on-surface-variant tabular-nums">
                        · {formatRelativeTime(email.receivedAt)}
                      </span>
                    </div>
                    <h3 className="font-headline font-semibold text-base text-on-surface-container">
                      {email.subject}
                    </h3>
                  </div>

                  <span className="font-mono text-[11px] text-on-surface-variant shrink-0">
                    {(Number(email.confidence || 0) * 100).toFixed(0)}% match
                  </span>
                </div>

                <p className="flex items-start gap-2 rounded bg-surface border border-outline-subtle p-3 text-xs sm:text-sm text-on-surface/90 leading-relaxed">
                  <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{email.summary}</span>
                </p>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="text-on-surface-variant">Action:</span>
                  <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface">
                    {email.actionTaken}
                  </span>
                  {email.linkedEventId && (
                    <span className="inline-flex items-center gap-1 text-primary-tint">
                      <CalendarClock className="w-3.5 h-3.5" /> Calendar + Reminders
                    </span>
                  )}
                  {email.linkedTaskId && (
                    <span className="inline-flex items-center gap-1 text-warning">
                      <CheckSquare className="w-3.5 h-3.5" /> Added to To-Do
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      <EmailDetailModal emailId={selectedId} onClose={() => setSelectedId(null)} />
    </AppShell>
  );
}
