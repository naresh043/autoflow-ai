export function formatRelativeTime(iso) {
  if (!iso) return 'Never';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function formatEventDate(iso) {
  if (!iso) return 'TBD';
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(iso) {
  if (!iso) return 'No due date';
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatReminder(reminder) {
  if (!reminder) return '';
  const mins = Number(reminder.minutes) || 0;
  const label = reminder.method === 'email' ? 'Email' : 'Popup';
  if (mins >= 1440) {
    const days = Math.round(mins / 1440);
    return `${label} ${days}d before`;
  }
  if (mins >= 60) {
    const hrs = Math.round(mins / 60);
    return `${label} ${hrs}h before`;
  }
  return `${label} ${mins}m before`;
}

export function getCategoryMeta(category) {
  switch (category) {
    case 'interview':
      return { label: 'Interview', className: 'bg-primary/15 text-primary-tint border border-primary/25' };
    case 'action_task':
      return { label: 'Action Task', className: 'bg-warning/15 text-warning border border-warning/25' };
    case 'urgent':
      return { label: 'Urgent', className: 'bg-error/15 text-error-text border border-error/25' };
    case 'newsletter':
      return { label: 'Digest', className: 'bg-surface-container-high text-on-surface-variant border border-outline' };
    default:
      return { label: 'Summarized', className: 'bg-success/15 text-success border border-success/25' };
  }
}

export function getActionBadgeClass(actionText) {
  const lower = String(actionText || '').toLowerCase();
  if (lower.includes('calendar') || lower.includes('interview')) {
    return 'bg-primary/15 text-primary-tint';
  }
  if (lower.includes('to-do') || lower.includes('task')) {
    return 'bg-warning/15 text-warning';
  }
  if (lower.includes('urgent')) {
    return 'bg-error/15 text-error-text';
  }
  if (lower.includes('draft')) {
    return 'bg-success/15 text-success';
  }
  return 'bg-surface-container-high text-on-surface-variant';
}
