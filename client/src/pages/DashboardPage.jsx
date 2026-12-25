import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Bell, CheckSquare, ArrowRight, Circle, CheckCircle2 } from 'lucide-react';
import AppShell from '../components/AppShell';
import MetricCard from '../components/MetricCard';
import ActivityChart from '../components/ActivityChart';
import ToggleSwitch from '../components/ToggleSwitch';
import EmailDetailModal from '../components/EmailDetailModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import {
  formatEventDate,
  formatRelativeTime,
  formatReminder,
  formatShortDate,
  getActionBadgeClass,
} from '../lib/utils';

export default function DashboardPage() {
  const { user, integrations } = useAuth();
  const { showToast } = useToast();

  const [range, setRange] = useState('7d');
  const [metrics, setMetrics] = useState(null);
  const [recentEmails, setRecentEmails] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmailId, setSelectedEmailId] = useState(null);

  const loadAll = useCallback(
    async (selectedRange = range) => {
      try {
        const [mRes, gRes, wRes] = await Promise.all([
          api.get(`/api/dashboard/metrics?range=${selectedRange}`),
          api.get('/api/gmail/recent?limit=5'),
          api.get('/api/workflows'),
        ]);
        setMetrics(mRes);
        setRecentEmails(gRes.items || []);
        setWorkflows(wRes.items || []);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [range, showToast]
  );

  useEffect(() => {
    loadAll(range);
  }, [range, loadAll]);

  const handleToggleWorkflow = async (wf, nextVal) => {
    try {
      await api.patch(`/api/workflows/${wf.id}`, { active: nextVal });
      setWorkflows((prev) => prev.map((item) => (item.id === wf.id ? { ...item, active: nextVal } : item)));
      showToast(`${wf.name} ${nextVal ? 'enabled' : 'paused'}`);
      loadAll(range);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleTask = async (task) => {
    try {
      await api.patch(`/api/tasks/${task.id}`, { completed: !task.completed });
      showToast(task.completed ? 'Task reopened' : 'Task completed');
      loadAll(range);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const firstName = (user?.name || 'Alex').split(' ')[0];
  const kpis = metrics?.kpis || {
    emailsProcessedToday: 0,
    emailsDelta: '+0%',
    activeWorkflows: 0,
    totalWorkflows: 0,
    workflowsDelta: '0 live',
    timeSavedHours: 0,
    timeSavedDelta: '+0%',
    successRate: 100,
    successRateDelta: '+0%',
  };

  const counts = metrics?.counts || {};
  const subtitle = `${counts.connectedAccounts || 1} Gmail account${
    (counts.connectedAccounts || 1) === 1 ? '' : 's'
  } synced · ${integrations.mode === 'live' ? 'Live Google API active' : 'Sandbox mode active'}`;

  return (
    <AppShell
      title={`Welcome back, ${firstName}`}
      subtitle={subtitle}
      onAfterSync={() => loadAll(range)}
    >
      {/* Top KPI Ribbon (4 equal cards matching Stitch Dashboard) */}
      <section aria-label="Key metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label="Emails Processed Today"
          value={loading ? '—' : kpis.emailsProcessedToday.toLocaleString()}
          delta={kpis.emailsDelta}
          strokeColor="#D0A374"
          sparkData={[14, 19, 17, 25, 22, 31, 35]}
        />
        <MetricCard
          label="Active AI Workflows"
          value={loading ? '—' : kpis.activeWorkflows}
          delta={kpis.workflowsDelta}
          strokeColor="#22C55E"
          sparkData={[2, 2, 3, 3, 4, 4, Math.max(1, kpis.activeWorkflows)]}
        />
        <MetricCard
          label="Time Saved (Hours)"
          value={loading ? '—' : `${kpis.timeSavedHours}h`}
          delta={kpis.timeSavedDelta}
          strokeColor="#D0A374"
          sparkData={[18, 22, 26, 30, 34, 39, 44]}
        />
        <MetricCard
          label="Success Rate (%)"
          value={loading ? '—' : `${kpis.successRate}%`}
          delta={kpis.successRateDelta}
          strokeColor="#22C55E"
          sparkData={[96, 97, 96.5, 98, 98.2, 99, kpis.successRate || 99.4]}
        />
      </section>

      {/* Middle Split: Activity Area Chart + Recent Gmail Live Feed */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8 min-w-0">
          <ActivityChart
            subtitle={metrics?.activity?.subtitle || 'Emails processed over the last 7 days'}
            points={metrics?.activity?.points || []}
            range={range}
            onRangeChange={setRange}
          />
        </div>

        <article className="xl:col-span-4 rounded-md bg-surface-container border border-outline p-5 sm:p-6 flex flex-col gap-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline font-semibold text-[16px] text-on-surface-container">
              Recent Gmail Activity
            </h2>
            <span className="inline-flex items-center gap-1.5 font-label text-xs font-medium text-success shrink-0">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              Live
            </span>
          </div>

          <div className="flex flex-col divide-y divide-outline">
            {recentEmails.length === 0 ? (
              <p className="py-8 text-center text-sm text-on-surface-variant">
                No emails processed yet. Click <strong>Sync Inbox</strong> to fetch messages.
              </p>
            ) : (
              recentEmails.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedEmailId(item.id)}
                  className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3 text-left hover:bg-surface-container-high/50 -mx-2 px-2 rounded transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-label text-sm font-semibold text-on-surface truncate">
                      {item.fromName}
                    </p>
                    <p className="font-body text-xs text-on-surface-variant truncate mt-0.5">
                      {item.summary || item.subject}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full font-label text-[10px] font-medium whitespace-nowrap ${getActionBadgeClass(
                        item.actionTaken
                      )}`}
                    >
                      {item.category === 'interview'
                        ? 'Scheduled'
                        : item.category === 'action_task'
                        ? 'To-Do Added'
                        : item.category === 'urgent'
                        ? 'Urgent'
                        : item.category === 'newsletter'
                        ? 'Digest'
                        : 'Draft Created'}
                    </span>
                    <span className="font-body text-[11px] text-on-surface-variant tabular-nums">
                      {formatRelativeTime(item.receivedAt)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
          <Link
            to="/inbox"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-label font-medium text-primary-tint hover:text-primary pt-1"
          >
            View all AI summaries <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </article>
      </section>

      {/* Auto-Scheduled Interviews & Pending To-Do Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <article className="rounded-md bg-surface-container border border-outline p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-primary-tint" />
              <h2 className="font-headline font-semibold text-[16px] text-on-surface-container">
                Upcoming Interviews &amp; Reminders
              </h2>
            </div>
            <Link to="/calendar" className="text-xs font-label text-primary-tint hover:text-primary">
              Open Calendar
            </Link>
          </div>
          {(metrics?.upcomingInterviews || []).length === 0 ? (
            <p className="py-6 text-center text-sm text-on-surface-variant">
              No interviews scheduled yet. Incoming interview invites will appear here automatically.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {metrics.upcomingInterviews.map((evt) => (
                <div
                  key={evt.id}
                  className="rounded border border-outline bg-surface p-3.5 flex flex-col gap-1.5"
                >
                  <p className="text-sm font-medium text-on-surface leading-snug">{evt.title}</p>
                  <p className="text-xs text-primary-tint">{formatEventDate(evt.startTime)}</p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {(evt.reminders || []).map((r, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary-tint text-[10px]"
                      >
                        <Bell className="w-2.5 h-2.5" />
                        {formatReminder(r)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="rounded-md bg-surface-container border border-outline p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-warning" />
              <h2 className="font-headline font-semibold text-[16px] text-on-surface-container">
                Action Tasks (To-Do)
              </h2>
            </div>
            <Link to="/tasks" className="text-xs font-label text-primary-tint hover:text-primary">
              View all tasks
            </Link>
          </div>
          {(metrics?.pendingTasks || []).length === 0 ? (
            <p className="py-6 text-center text-sm text-on-surface-variant">
              All caught up! Action emails will add tasks here automatically.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {metrics.pendingTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => handleToggleTask(task)}
                  className="w-full text-left rounded border border-outline bg-surface hover:border-primary/40 p-3 flex items-start gap-3 transition-colors"
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-on-surface-variant shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-on-surface leading-snug">{task.title}</p>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">
                      Due {formatShortDate(task.dueDate)}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium capitalize shrink-0 ${
                      task.priority === 'high'
                        ? 'bg-error/15 text-error-text'
                        : task.priority === 'medium'
                        ? 'bg-warning/15 text-warning'
                        : 'bg-surface-container-high text-on-surface-variant'
                    }`}
                  >
                    {task.priority}
                  </span>
                </button>
              ))}
            </div>
          )}
        </article>
      </section>

      {/* Active Workflows Table (Matches Stitch Dashboard) */}
      <section className="rounded-md bg-surface-container border border-outline overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-outline flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline font-semibold text-[16px] text-on-surface-container">
              Active Workflows
            </h2>
            <p className="font-body text-xs sm:text-[13px] text-on-surface-variant">
              Manage automated Gmail triggers, routing rules, and execution status
            </p>
          </div>
          <Link
            to="/workflows"
            className="font-label text-xs font-medium text-primary-tint hover:text-primary transition-colors"
          >
            View all {workflows.length} workflows
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-outline bg-surface font-label text-xs font-medium text-on-surface-variant">
                <th className="py-3 px-5 sm:px-6">Workflow Name</th>
                <th className="py-3 px-4">Trigger Rule</th>
                <th className="py-3 px-4">Linked Gmail Account</th>
                <th className="py-3 px-4 text-right">Execution Count</th>
                <th className="py-3 px-4">Last Run</th>
                <th className="py-3 px-5 sm:px-6 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline font-body text-[13px]">
              {workflows.slice(0, 5).map((wf) => (
                <tr key={wf.id} className="hover:bg-surface-container-high transition-colors">
                  <td className="py-3.5 px-5 sm:px-6 font-semibold text-on-surface">{wf.name}</td>
                  <td className="py-3.5 px-4 text-on-surface-variant max-w-xs truncate">
                    {wf.triggerRule}
                  </td>
                  <td className="py-3.5 px-4 text-on-surface-variant">{wf.accountEmail}</td>
                  <td className="py-3.5 px-4 text-right font-medium text-on-surface tabular-nums">
                    {(wf.executionCount || 0).toLocaleString()}
                  </td>
                  <td className={`py-3.5 px-4 tabular-nums ${wf.active ? 'text-success' : 'text-primary-tint'}`}>
                    {wf.lastRunAt ? formatRelativeTime(wf.lastRunAt) : 'Paused'}
                  </td>
                  <td className="py-3.5 px-5 sm:px-6 text-right">
                    <ToggleSwitch
                      checked={wf.active}
                      label={`Toggle ${wf.name}`}
                      onChange={(next) => handleToggleWorkflow(wf, next)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <EmailDetailModal emailId={selectedEmailId} onClose={() => setSelectedEmailId(null)} />
    </AppShell>
  );
}
