import { useEffect, useState } from 'react';
import { Save, Shield } from 'lucide-react';
import AppShell from '../components/AppShell';
import ToggleSwitch from '../components/ToggleSwitch';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

export default function SettingsPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState(null);
  const [environment, setEnvironment] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/api/settings')
      .then((res) => {
        setSettings(res.settings);
        setEnvironment(res.environment);
      })
      .catch((err) => showToast(err.message, 'error'));
  }, [showToast]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await api.patch('/api/settings', {
        ...settings,
        defaultEmailReminderMinutes: Number(settings.defaultEmailReminderMinutes) || 1440,
        defaultPopupReminderMinutes: Number(settings.defaultPopupReminderMinutes) || 30,
        autoSyncIntervalMinutes: Number(settings.autoSyncIntervalMinutes) || 5,
      });
      setSettings(res.settings);
      showToast('Platform settings saved');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return (
      <AppShell title="Platform Settings" subtitle="Configure AI tone, reminders, and safety gates.">
        <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
          Loading settings...
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Platform Settings"
      subtitle="Control AI reply tone, default interview reminders, auto-sync polling, and safety guardrails."
    >
      <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 flex flex-col gap-5">
          {/* Workspace & AI Tone */}
          <section className="rounded-md bg-surface-container border border-outline p-5 flex flex-col gap-4">
            <h2 className="font-headline font-semibold text-base text-on-surface-container">
              Workspace &amp; AI Preferences
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-on-surface-variant mb-1.5">Workspace Name</label>
                <input
                  value={settings.workspaceName}
                  onChange={(e) => setSettings({ ...settings, workspaceName: e.target.value })}
                  className="w-full rounded border border-outline bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-on-surface-variant mb-1.5">Organization</label>
                <input
                  value={settings.organizationName}
                  onChange={(e) => setSettings({ ...settings, organizationName: e.target.value })}
                  className="w-full rounded border border-outline bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-on-surface-variant mb-2">AI Response Tone</label>
              <div className="flex flex-wrap gap-2">
                {['Formal', 'Friendly', 'Concise'].map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setSettings({ ...settings, aiTone: tone })}
                    className={`px-4 py-2 rounded border text-xs font-label font-medium transition-colors ${
                      settings.aiTone === tone
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface border-outline text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tone}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Automation Guardrails */}
          <section className="rounded-md bg-surface-container border border-outline p-5 flex flex-col gap-4">
            <h2 className="font-headline font-semibold text-base text-on-surface-container">
              Automation Rules &amp; Safety Gates
            </h2>

            <div className="flex items-center justify-between gap-4 py-2 border-b border-outline-subtle">
              <div>
                <p className="text-sm font-medium text-on-surface">Force Draft Only Mode</p>
                <p className="text-xs text-on-surface-variant">
                  Save AI replies as Gmail drafts instead of sending automatically.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.forceDraftOnly}
                label="Force Draft Only"
                onChange={(v) => setSettings({ ...settings, forceDraftOnly: v })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-2 border-b border-outline-subtle">
              <div>
                <p className="text-sm font-medium text-on-surface">Auto-Schedule Interview Emails</p>
                <p className="text-xs text-on-surface-variant">
                  Automatically create Google Calendar events and reminders for interview invitations.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.autoScheduleInterviews}
                label="Auto-Schedule Interviews"
                onChange={(v) => setSettings({ ...settings, autoScheduleInterviews: v })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-2 border-b border-outline-subtle">
              <div>
                <p className="text-sm font-medium text-on-surface">Auto-Extract Action Tasks to To-Do</p>
                <p className="text-xs text-on-surface-variant">
                  Create prioritized To-Do items whenever an incoming email asks for action or approval.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.autoExtractTasks}
                label="Auto-Extract Tasks"
                onChange={(v) => setSettings({ ...settings, autoExtractTasks: v })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs text-on-surface-variant mb-1.5">
                  Default Email Reminder (minutes before)
                </label>
                <input
                  type="number"
                  min="5"
                  value={settings.defaultEmailReminderMinutes}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultEmailReminderMinutes: Number(e.target.value) })
                  }
                  className="w-full rounded border border-outline bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-on-surface-variant mb-1.5">
                  Default Popup Reminder (minutes before)
                </label>
                <input
                  type="number"
                  min="5"
                  value={settings.defaultPopupReminderMinutes}
                  onChange={(e) =>
                    setSettings({ ...settings, defaultPopupReminderMinutes: Number(e.target.value) })
                  }
                  className="w-full rounded border border-outline bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-outline-subtle">
              <div>
                <p className="text-sm font-medium text-on-surface">Background Inbox Polling</p>
                <p className="text-xs text-on-surface-variant">
                  Periodically read new inbox messages every {settings.autoSyncIntervalMinutes} minutes.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min="1"
                  max="60"
                  aria-label="Polling interval in minutes"
                  value={settings.autoSyncIntervalMinutes}
                  onChange={(e) =>
                    setSettings({ ...settings, autoSyncIntervalMinutes: Number(e.target.value) })
                  }
                  className="w-16 rounded border border-outline bg-surface px-2 py-1 text-xs text-on-surface text-center"
                />
                <ToggleSwitch
                  checked={settings.autoSyncEnabled}
                  label="Background Polling"
                  onChange={(v) => setSettings({ ...settings, autoSyncEnabled: v })}
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary hover:bg-primary-hover text-on-primary font-label font-semibold text-sm transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>

        {/* Runtime Diagnostics Card (No secrets ever shown) */}
        <aside className="xl:col-span-4 rounded-md bg-surface-container border border-outline p-5 h-fit flex flex-col gap-3">
          <div className="flex items-center gap-2 text-primary-tint font-label font-semibold text-sm">
            <Shield className="w-4 h-4" />
            Environment Diagnostics
          </div>
          <p className="text-xs text-on-surface-variant">
            Sensitive credentials are read strictly from <code className="font-mono text-primary-tint">server/.env</code>.
          </p>
          <dl className="flex flex-col gap-2 text-xs pt-2 border-t border-outline-subtle">
            <div className="flex justify-between gap-2">
              <dt className="text-on-surface-variant">Runtime</dt>
              <dd className="font-mono text-on-surface">{environment?.nodeEnv}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-on-surface-variant">Google OAuth</dt>
              <dd className={environment?.googleConfigured ? 'text-success font-medium' : 'text-warning font-medium'}>
                {environment?.googleConfigured ? 'Configured' : 'Sandbox Fallback'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-on-surface-variant">AI Engine</dt>
              <dd className="font-mono text-on-surface truncate">{environment?.aiModel}</dd>
            </div>
          </dl>
        </aside>
      </form>
    </AppShell>
  );
}
