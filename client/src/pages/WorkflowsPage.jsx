import { useCallback, useEffect, useState } from 'react';
import { Plus, Copy, Pencil, Trash2 } from 'lucide-react';
import AppShell from '../components/AppShell';
import ToggleSwitch from '../components/ToggleSwitch';
import WorkflowModal from '../components/WorkflowModal';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/utils';

export default function WorkflowsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const loadWorkflows = useCallback(async () => {
    try {
      const qs = filter === 'all' ? '' : `?status=${filter}`;
      const res = await api.get(`/api/workflows${qs}`);
      setItems(res.items || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [filter, showToast]);

  useEffect(() => {
    loadWorkflows();
  }, [loadWorkflows]);

  const handleSave = async (payload) => {
    if (editing?.id) {
      await api.patch(`/api/workflows/${editing.id}`, payload);
      showToast(`Updated "${payload.name}"`);
    } else {
      await api.post('/api/workflows', payload);
      showToast(`Created "${payload.name}"`);
    }
    setEditing(null);
    loadWorkflows();
  };

  const handleToggle = async (wf, next) => {
    try {
      await api.patch(`/api/workflows/${wf.id}`, { active: next });
      setItems((prev) => prev.map((w) => (w.id === wf.id ? { ...w, active: next } : w)));
      showToast(`${wf.name} ${next ? 'activated' : 'paused'}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleClone = async (wf) => {
    try {
      await api.post(`/api/workflows/${wf.id}/clone`, {});
      showToast(`Cloned "${wf.name}"`);
      loadWorkflows();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (wf) => {
    try {
      await api.delete(`/api/workflows/${wf.id}`);
      setItems((prev) => prev.filter((w) => w.id !== wf.id));
      showToast(`Deleted "${wf.name}"`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AppShell
      title="AI Workflows"
      subtitle="Define event-driven Gmail triggers and automated Calendar, Task, and Draft actions."
      onAfterSync={loadWorkflows}
      headerActions={
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded bg-primary hover:bg-primary-hover text-on-primary font-label font-semibold text-xs sm:text-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Workflow</span>
        </button>
      }
    >
      <div className="flex gap-2">
        {['all', 'active', 'inactive'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 rounded-full text-xs font-label font-medium capitalize border transition-colors ${
              filter === st
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container text-on-surface-variant border-outline hover:text-on-surface'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
          Loading workflows...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
          No workflows found. Create one to start automating your inbox.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((wf) => (
            <article
              key={wf.id}
              className="rounded-md bg-surface-container border border-outline hover:border-primary/40 p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-headline font-semibold text-base text-on-surface-container truncate">
                      {wf.name}
                    </h3>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">{wf.accountEmail}</p>
                  </div>
                  <ToggleSwitch
                    checked={wf.active}
                    label={`Toggle ${wf.name}`}
                    onChange={(next) => handleToggle(wf, next)}
                  />
                </div>
                {wf.description && (
                  <p className="text-xs text-on-surface-variant leading-relaxed">{wf.description}</p>
                )}
                <p className="text-xs text-on-surface bg-surface border border-outline-subtle rounded px-3 py-2">
                  <span className="text-primary-tint font-medium">Trigger:</span> {wf.triggerRule}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(wf.actions || []).map((a) => (
                    <span
                      key={a}
                      className="px-2 py-0.5 rounded-full bg-surface-container-high border border-outline text-[10px] text-on-surface font-mono"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-subtle">
                <span className="text-[11px] text-on-surface-variant tabular-nums">
                  {(wf.executionCount || 0).toLocaleString()} runs · Last:{' '}
                  {wf.lastRunAt ? formatRelativeTime(wf.lastRunAt) : 'Never'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(wf);
                      setModalOpen(true);
                    }}
                    title="Edit workflow"
                    className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleClone(wf)}
                    title="Clone workflow"
                    className="p-1.5 rounded text-on-surface-variant hover:text-primary-tint hover:bg-surface-container-high"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(wf)}
                    title="Delete workflow"
                    className="p-1.5 rounded text-on-surface-variant hover:text-error-text hover:bg-error-container/50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <WorkflowModal
        open={modalOpen}
        initialData={editing}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />
    </AppShell>
  );
}
