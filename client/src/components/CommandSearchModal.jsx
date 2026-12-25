import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, LayoutDashboard, Mail, CalendarClock, CheckSquare, GitBranch, ReceiptText, Layers, Settings } from 'lucide-react';

const SHORTCUTS = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, group: 'Navigate' },
  { label: 'Inbox & AI Summaries', to: '/inbox', icon: Mail, group: 'Navigate' },
  { label: 'Calendar & Reminders', to: '/calendar', icon: CalendarClock, group: 'Navigate' },
  { label: 'To-Do / Tasks', to: '/tasks', icon: CheckSquare, group: 'Navigate' },
  { label: 'AI Workflows', to: '/workflows', icon: GitBranch, group: 'Navigate' },
  { label: 'Connected Accounts', to: '/accounts', icon: Mail, group: 'Navigate' },
  { label: 'Automation Logs', to: '/logs', icon: ReceiptText, group: 'Navigate' },
  { label: 'Templates Library', to: '/templates', icon: Layers, group: 'Navigate' },
  { label: 'Platform Settings', to: '/settings', icon: Settings, group: 'Navigate' },
];

export default function CommandSearchModal({ open, onClose }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  if (!open) return null;

  const filtered = SHORTCUTS.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick command search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg bg-surface-container border border-outline shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-outline">
          <Search className="w-4 h-4 text-on-surface-variant shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page or automation tool..."
            className="w-full bg-transparent text-sm text-on-surface placeholder-on-surface-variant focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 rounded-sm bg-surface border border-outline font-mono text-[11px] text-on-surface-variant">
            Esc
          </kbd>
        </div>

        <ul className="max-h-72 overflow-y-auto p-2 flex flex-col gap-1">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-on-surface-variant">
              No matching pages found.
            </li>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(item.to);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded text-sm text-on-surface hover:bg-surface-container-high transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-primary-tint" />
                      {item.label}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-on-surface-variant" />
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
