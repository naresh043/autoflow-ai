import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatShortDate } from '../lib/utils';

export default function LogsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState({ items: [], page: 1, totalPages: 1, total: 0 });
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (status !== 'all') params.set('status', status);
      if (query.trim()) params.set('query', query.trim());
      const res = await api.get(`/api/logs?${params.toString()}`);
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, status, query, showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <AppShell
      title="Automation Logs"
      subtitle="Full audit trail of every email classification, calendar schedule, and task created."
      onAfterSync={loadLogs}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-2">
          {['all', 'success', 'pending', 'failed'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatus(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-label font-medium capitalize border transition-colors ${
                status === st
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container text-on-surface-variant border-outline hover:text-on-surface'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search sender, subject, action..."
            className="w-full rounded border border-outline bg-surface-container pl-9 pr-3 py-2 text-xs text-on-surface placeholder-on-surface-variant focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <section className="rounded-md bg-surface-container border border-outline overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-outline bg-surface font-label text-xs font-medium text-on-surface-variant">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Workflow</th>
                <th className="py-3 px-4">Source / Subject</th>
                <th className="py-3 px-4">Action Output</th>
                <th className="py-3 px-4 text-right">Confidence</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-on-surface-variant">
                    Loading logs...
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-on-surface-variant">
                    No matching logs found.
                  </td>
                </tr>
              ) : (
                data.items.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-container-high transition-colors">
                    <td className="py-3 px-4 text-on-surface-variant whitespace-nowrap tabular-nums">
                      {formatShortDate(log.timestamp)}
                    </td>
                    <td className="py-3 px-4 font-medium text-on-surface whitespace-nowrap">
                      {log.workflowName}
                    </td>
                    <td className="py-3 px-4 max-w-[240px]">
                      <p className="text-on-surface truncate">{log.subject}</p>
                      <p className="text-[11px] text-on-surface-variant truncate">{log.sourceSender}</p>
                    </td>
                    <td className="py-3 px-4 text-on-surface-variant max-w-[280px]">
                      <p className="truncate">{log.actionOutput}</p>
                      {log.error && <p className="text-error-text mt-0.5 truncate">{log.error}</p>}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-on-surface tabular-nums">
                      {(Number(log.confidence || 0) * 100).toFixed(0)}%
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          log.status === 'Success'
                            ? 'bg-success/15 text-success'
                            : log.status === 'Pending'
                            ? 'bg-warning/15 text-warning'
                            : 'bg-error/15 text-error-text'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-outline flex items-center justify-between text-xs text-on-surface-variant">
            <span>
              Page {data.page} of {data.totalPages} ({data.total} records)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-outline disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded border border-outline disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </AppShell>
  );
}
