import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const ACTION_OPTIONS = [
  { id: 'summarize', label: 'Summarize Email' },
  { id: 'calendar_event', label: 'Schedule Calendar Event' },
  { id: 'reminder:24h,30m', label: 'Create Reminders (24h & 30m)' },
  { id: 'create_task', label: 'Add Action to To-Do' },
  { id: 'draft_reply', label: 'Auto-Draft Reply' },
  { id: 'label:Urgent', label: 'Label as Urgent' },
  { id: 'label:Interview', label: 'Label as Interview' },
  { id: 'label:Digest', label: 'Label as Digest' },
];

export default function WorkflowModal({ open, initialData = null, onClose, onSave }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [triggerType, setTriggerType] = useState('keyword');
  const [triggerValue, setTriggerValue] = useState('');
  const [accountEmail, setAccountEmail] = useState('alex@autoflow.ai');
  const [actions, setActions] = useState(['summarize', 'create_task']);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initialData?.name || '');
    setDescription(initialData?.description || '');
    setTriggerType(initialData?.triggerType || 'keyword');
    setTriggerValue(initialData?.triggerValue || '');
    setAccountEmail(initialData?.accountEmail || 'alex@autoflow.ai');
    setActions(
      Array.isArray(initialData?.actions) && initialData.actions.length > 0
        ? initialData.actions
        : ['summarize', 'create_task']
    );
    setActive(initialData?.active !== false);
  }, [open, initialData]);

  if (!open) return null;

  const toggleAction = (id) => {
    setActions((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const triggerRule =
        triggerType === 'sender'
          ? `Sender/Domain matches: ${triggerValue || 'any'}`
          : triggerType === 'attachment'
          ? `Has attachment matching: ${triggerValue || 'any'}`
          : `Contains keywords: ${triggerValue || 'any'}`;

      await onSave({
        name: name.trim(),
        description: description.trim(),
        triggerType,
        triggerValue: triggerValue.trim(),
        triggerRule,
        accountEmail: accountEmail.trim(),
        actions: actions.length ? actions : ['summarize'],
        active,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg bg-surface-container border border-outline shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-outline">
          <h2 className="font-headline font-semibold text-lg text-on-surface-container">
            {initialData?.id ? 'Edit Workflow' : 'New Automation Workflow'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 inline-flex items-center justify-center rounded border border-outline text-on-surface-variant hover:text-on-surface"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
              Workflow Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Interview Auto-Scheduler"
              className="w-full rounded border border-outline bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What should this workflow automate?"
              className="w-full rounded border border-outline bg-surface px-3.5 py-2 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                Trigger Type
              </label>
              <select
                value={triggerType}
                onChange={(e) => setTriggerType(e.target.value)}
                className="w-full rounded border border-outline bg-surface px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="keyword">Keyword Match</option>
                <option value="sender">Sender / Domain</option>
                <option value="attachment">Attachment</option>
                <option value="label">Gmail Label</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
                Linked Account
              </label>
              <input
                value={accountEmail}
                onChange={(e) => setAccountEmail(e.target.value)}
                className="w-full rounded border border-outline bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-1.5">
              Trigger Condition (comma-separated)
            </label>
            <input
              value={triggerValue}
              onChange={(e) => setTriggerValue(e.target.value)}
              placeholder="interview, technical round, panel"
              className="w-full rounded border border-outline bg-surface px-3.5 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-on-surface-variant mb-2">
              Automated Actions
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ACTION_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className="flex items-center gap-2.5 rounded border border-outline bg-surface px-3 py-2 cursor-pointer hover:border-primary/40 text-xs text-on-surface"
                >
                  <input
                    type="checkbox"
                    checked={actions.includes(opt.id)}
                    onChange={() => toggleAction(opt.id)}
                    className="w-4 h-4 rounded-sm border-outline bg-surface"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="w-4 h-4 rounded-sm border-outline bg-surface"
            />
            <span>Enable workflow immediately</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-outline">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded border border-outline text-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded bg-primary hover:bg-primary-hover text-on-primary font-label font-semibold text-sm transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving...' : initialData?.id ? 'Save Changes' : 'Create Workflow'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
