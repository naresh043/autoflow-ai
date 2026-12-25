import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw, Unlink, KeyRound } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/utils';

export default function ConnectedAccountsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState({ items: [], googleConfigured: false, requiredScopes: [], redirectUri: '' });
  const [loading, setLoading] = useState(true);

  const loadAccounts = useCallback(async () => {
    try {
      const res = await api.get('/api/accounts');
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleRevoke = async (acc) => {
    try {
      await api.post(`/api/accounts/${acc.id}/revoke`, {});
      showToast(`Revoked access for ${acc.email}`, 'info');
      loadAccounts();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AppShell
      title="Connected Accounts"
      subtitle="Manage Google OAuth 2.0 accounts, token health, and granted Gmail, Calendar & Tasks scopes."
      onAfterSync={loadAccounts}
    >
      {!data.googleConfigured && (
        <section className="rounded-md bg-surface-container border border-primary/35 p-5 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-primary-tint font-label font-semibold text-sm">
            <KeyRound className="w-4 h-4" />
            Live Google OAuth Setup Required for Real Gmail / Calendar / Tasks
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            Right now you are running in <strong>Sandbox Demo Mode</strong>. To connect your real Gmail inbox,
            Google Calendar reminders, and Google Tasks, add these keys to{' '}
            <code className="font-mono text-primary-tint">server/.env</code> (copied from your Google Cloud Console OAuth client):
          </p>
          <pre className="rounded bg-surface border border-outline p-3 font-mono text-[11px] text-on-surface overflow-x-auto">
{`GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=${data.redirectUri || 'http://localhost:5000/api/auth/google/callback'}
GEMINI_API_KEY=your_gemini_api_key   # optional`}
          </pre>
        </section>
      )}

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
            Loading accounts...
          </div>
        ) : (
          data.items.map((acc) => {
            const dotClass =
              acc.tokenHealth === 'valid'
                ? 'bg-success'
                : acc.tokenHealth === 'revoked'
                ? 'bg-error'
                : 'bg-warning';

            return (
              <article
                key={acc.id}
                className="rounded-md bg-surface-container border border-outline p-5 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-primary/15 border border-primary/35 flex items-center justify-center text-primary-tint font-semibold shrink-0">
                      G
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-headline font-semibold text-base text-on-surface-container truncate">
                          {acc.email}
                        </h3>
                        <span className={`w-2.5 h-2.5 rounded-full ${dotClass}`} title={acc.tokenHealth} />
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        Mode: <span className="capitalize text-on-surface">{acc.mode}</span> · Status:{' '}
                        <span className="capitalize text-on-surface">{acc.status}</span> · Last sync:{' '}
                        {formatRelativeTime(acc.lastSyncAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href="/api/auth/google"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline bg-surface hover:border-primary/50 text-xs font-label text-on-surface"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {acc.status === 'revoked' ? 'Reconnect Google' : 'Re-authorize'}
                    </a>
                    {acc.status !== 'revoked' && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(acc)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-error/40 bg-error-container/50 hover:bg-error-container text-xs font-label text-error-text"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        Revoke
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant mb-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-success" />
                    Granted OAuth Scopes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(acc.scopes || []).map((scope) => (
                      <span
                        key={scope}
                        className="px-2 py-0.5 rounded-full bg-surface border border-outline font-mono text-[10px] text-on-surface-variant"
                      >
                        {scope.replace('https://www.googleapis.com/auth/', '')}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </AppShell>
  );
}
