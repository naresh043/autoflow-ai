import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Mail,
  CalendarClock,
  CheckSquare,
  GitBranch,
  Link2,
  ReceiptText,
  Layers,
  Settings,
  Search,
  Bell,
  Plus,
  RefreshCw,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import clsx from 'clsx';
import BrandLogo from './BrandLogo';
import CommandSearchModal from './CommandSearchModal';
import WorkflowModal from './WorkflowModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/inbox', label: 'Inbox Summaries', icon: Mail },
  { to: '/calendar', label: 'Calendar & Reminders', icon: CalendarClock },
  { to: '/tasks', label: 'To-Do / Tasks', icon: CheckSquare },
  { to: '/workflows', label: 'AI Workflows', icon: GitBranch },
  { to: '/accounts', label: 'Connected Accounts', icon: Link2 },
  { to: '/logs', label: 'Automation Logs', icon: ReceiptText },
  { to: '/templates', label: 'Templates', icon: Layers },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppShell({ children, title, subtitle, onAfterSync, headerActions }) {
  const { user, integrations, logout, refreshAuth } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [workflowModalOpen, setWorkflowModalOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await api.post('/api/gmail/sync', {});
      if (res.skipped) {
        showToast(res.reason || 'Sync skipped', 'info');
      } else {
        showToast(
          `Synced ${res.processedCount} email${res.processedCount === 1 ? '' : 's'} · ${res.eventsCreated} event${res.eventsCreated === 1 ? '' : 's'} · ${res.tasksCreated} task${res.tasksCreated === 1 ? '' : 's'}`
        );
      }
      await refreshAuth();
      if (onAfterSync) onAfterSync(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateWorkflow = async (payload) => {
    await api.post('/api/workflows', payload);
    showToast(`Created workflow "${payload.name}"`);
    if (onAfterSync) onAfterSync();
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const tokenDotClass =
    integrations.tokenHealth === 'valid'
      ? 'bg-success'
      : integrations.tokenHealth === 'revoked'
      ? 'bg-error'
      : 'bg-warning';

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between px-2">
          <BrandLogo glow />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden w-8 h-8 inline-flex items-center justify-center rounded border border-outline text-on-surface-variant hover:text-on-surface"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded text-sm transition-colors duration-150',
                    isActive
                      ? 'bg-primary/15 border-l-2 border-primary text-on-surface font-label font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high font-body'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={clsx(
                        'w-[18px] h-[18px] shrink-0',
                        isActive ? 'text-primary-tint' : 'text-on-surface-variant'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile Card */}
      <div className="mt-6 pt-4 border-t border-outline flex flex-col gap-2">
        <div className="flex items-center gap-3 p-2.5 rounded-md bg-surface border border-outline">
          <div className="relative shrink-0">
            {user?.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                className="w-9 h-9 rounded-full object-cover border border-primary/40"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center font-label text-xs font-semibold text-primary-tint">
                {user?.avatarInitials || 'AF'}
              </div>
            )}
            <span
              title={integrations.mode === 'live' ? 'Google OAuth connected' : 'Sandbox mode active'}
              className={clsx(
                'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface',
                tokenDotClass
              )}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-label text-sm font-semibold text-on-surface truncate">
              {user?.name || 'Alex Mercer'}
            </p>
            <p className="font-body text-[11px] text-on-surface-variant truncate">
              {user?.email || 'alex@autoflow.ai'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="p-1.5 rounded text-on-surface-variant hover:text-error-text hover:bg-error-container/50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        <div className="px-2 flex items-center justify-between text-[11px] text-on-surface-variant">
          <span>{integrations.mode === 'live' ? 'Live Google API' : 'Sandbox Demo Mode'}</span>
          <span
            className={clsx(
              'px-1.5 py-0.5 rounded-full font-medium',
              integrations.aiConfigured
                ? 'bg-success/15 text-success'
                : 'bg-primary/15 text-primary-tint'
            )}
          >
            {integrations.aiConfigured ? 'Gemini AI' : 'Smart Fallback'}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-surface flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-[248px] lg:shrink-0 bg-surface-container border-r border-outline px-4 py-6 sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full bg-surface-container border-r border-outline px-4 py-5 overflow-y-auto shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-outline bg-surface/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-outline bg-surface-container text-on-surface hover:bg-surface-container-high shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline font-semibold text-xl sm:text-[24px] leading-tight text-on-surface truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="font-body text-xs sm:text-[13px] text-on-surface-variant truncate mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap sm:flex-nowrap justify-end">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex-1 sm:flex-initial sm:w-56 lg:w-64 flex items-center justify-between gap-2 rounded border border-outline bg-surface-container px-3 py-2 text-xs text-on-surface-variant hover:border-primary/40 transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Search workflows or logs...</span>
              </span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded-sm bg-surface border border-outline font-mono text-[10px]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={handleSyncNow}
              disabled={syncing}
              title="Read new Gmail messages now"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-outline bg-surface-container text-on-surface text-xs font-label font-medium hover:border-primary/50 hover:bg-surface-container-high transition-colors disabled:opacity-60 shrink-0"
            >
              <RefreshCw className={clsx('w-3.5 h-3.5', syncing && 'animate-spin')} />
              <span className="hidden sm:inline">{syncing ? 'Syncing...' : 'Sync Inbox'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/inbox')}
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded border border-outline bg-surface-container text-on-surface-variant hover:text-on-surface hover:border-primary/50 transition-colors shrink-0"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-primary text-on-primary font-label text-[10px] font-bold flex items-center justify-center">
                3
              </span>
            </button>

            {headerActions || (
              <button
                type="button"
                onClick={() => setWorkflowModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded bg-primary hover:bg-primary-hover text-on-primary font-label font-semibold text-xs sm:text-sm transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Workflow</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
          {children}
        </main>
      </div>

      <CommandSearchModal open={commandOpen} onClose={() => setCommandOpen(false)} />
      <WorkflowModal
        open={workflowModalOpen}
        onClose={() => setWorkflowModalOpen(false)}
        onSave={handleCreateWorkflow}
      />
    </div>
  );
}
