import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, Mail } from 'lucide-react';
import AppShell from '../components/AppShell';
import EmailDetailModal from '../components/EmailDetailModal';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatShortDate } from '../lib/utils';

export default function TasksPage() {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const [newDue, setNewDue] = useState('');
  const [selectedEmailId, setSelectedEmailId] = useState(null);

  const loadTasks = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (priorityFilter !== 'all') params.set('priority', priorityFilter);
      const res = await api.get(`/api/tasks?${params.toString()}`);
      setTasks(res.items || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, showToast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      await api.post('/api/tasks', {
        title: newTitle.trim(),
        priority: newPriority,
        dueDate: newDue ? new Date(newDue).toISOString() : null,
      });
      setNewTitle('');
      setNewDue('');
      showToast('Task added to To-Do list');
      loadTasks();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggle = async (task) => {
    try {
      await api.patch(`/api/tasks/${task.id}`, { completed: !task.completed });
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: !t.completed } : t))
      );
      showToast(task.completed ? 'Task reopened' : 'Task marked complete');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (task) => {
    try {
      await api.delete(`/api/tasks/${task.id}`);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      showToast('Task deleted');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AppShell
      title="To-Do / Tasks"
      subtitle="Action items extracted from incoming emails are tracked here and synced to Google Tasks."
      onAfterSync={loadTasks}
    >
      {/* Quick Add Task Bar */}
      <form
        onSubmit={handleAddTask}
        className="rounded-md bg-surface-container border border-outline p-4 flex flex-col sm:flex-row gap-2.5"
      >
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a new action task..."
          className="flex-1 rounded border border-outline bg-surface px-3.5 py-2.5 text-sm text-on-surface placeholder-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <div className="flex gap-2">
          <select
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value)}
            aria-label="Task priority"
            className="rounded border border-outline bg-surface px-3 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <input
            type="date"
            value={newDue}
            onChange={(e) => setNewDue(e.target.value)}
            aria-label="Due date"
            className="rounded border border-outline bg-surface px-3 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-primary hover:bg-primary-hover text-on-primary font-label font-semibold text-sm shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add</span>
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {['all', 'pending', 'completed'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-label font-medium capitalize border transition-colors ${
                statusFilter === st
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container text-on-surface-variant border-outline hover:text-on-surface'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          aria-label="Filter by priority"
          className="rounded border border-outline bg-surface-container px-3 py-1.5 text-xs text-on-surface focus:border-primary focus:outline-none"
        >
          <option value="all">All priorities</option>
          <option value="high">High priority</option>
          <option value="medium">Medium priority</option>
          <option value="low">Low priority</option>
        </select>
      </div>

      {/* Task List */}
      <div className="flex flex-col gap-2.5">
        {loading ? (
          <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
            Loading tasks...
          </div>
        ) : tasks.length === 0 ? (
          <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
            No tasks match your filter.
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className="rounded-md bg-surface-container border border-outline hover:border-primary/40 p-4 flex items-start gap-3 transition-colors"
            >
              <button
                type="button"
                onClick={() => handleToggle(task)}
                aria-label={`Mark ${task.title} ${task.completed ? 'incomplete' : 'complete'}`}
                className="mt-0.5 shrink-0"
              >
                {task.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-success" />
                ) : (
                  <Circle className="w-5 h-5 text-on-surface-variant hover:text-primary" />
                )}
              </button>

              <div className="min-w-0 flex-1 flex flex-col gap-1">
                <p
                  className={`text-sm font-medium leading-snug ${
                    task.completed ? 'line-through text-on-surface-variant' : 'text-on-surface'
                  }`}
                >
                  {task.title}
                </p>
                {task.notes && (
                  <p className="text-xs text-on-surface-variant leading-relaxed">{task.notes}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-on-surface-variant">
                  <span
                    className={`px-2 py-0.5 rounded-full font-medium capitalize ${
                      task.priority === 'high'
                        ? 'bg-error/15 text-error-text'
                        : task.priority === 'medium'
                        ? 'bg-warning/15 text-warning'
                        : 'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    {task.priority}
                  </span>
                  <span className="tabular-nums">Due: {formatShortDate(task.dueDate)}</span>
                  <span className={task.syncedToGoogle ? 'text-success' : 'text-primary-tint'}>
                    {task.syncedToGoogle ? '· Google Tasks synced' : '· Local / Sandbox'}
                  </span>
                  {task.sourceEmailId && (
                    <button
                      type="button"
                      onClick={() => setSelectedEmailId(task.sourceEmailId)}
                      className="inline-flex items-center gap-1 text-primary-tint hover:text-primary"
                    >
                      <Mail className="w-3 h-3" /> Source email
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDelete(task)}
                aria-label={`Delete ${task.title}`}
                className="p-1.5 rounded text-on-surface-variant hover:text-error-text hover:bg-error-container/50 transition-colors shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <EmailDetailModal emailId={selectedEmailId} onClose={() => setSelectedEmailId(null)} />
    </AppShell>
  );
}
