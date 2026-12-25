import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Sparkles } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const OAUTH_ERROR_MAP = {
  not_configured:
    'Google OAuth credentials are not set in server/.env yet. Use Demo Workspace or email/password sign-in for now.',
  invalid_state: 'OAuth session expired or failed CSRF check. Please try again.',
  exchange_failed: 'Could not complete Google OAuth handshake. Check your redirect URI in Google Cloud Console.',
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const { user, integrations, login, register, loginDemo } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [nameError, setNameError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) navigate('/', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    const oauthError = searchParams.get('oauthError');
    if (oauthError) {
      setFormError(OAUTH_ERROR_MAP[oauthError] || `Google sign-in error: ${oauthError}`);
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const validEmail = emailRegex.test(email.trim());
    const validPassword = password.length >= 8;
    const validName = mode === 'login' || name.trim().length >= 2;

    setNameError(validName ? '' : 'Enter your full name.');
    setEmailError(validEmail ? '' : 'Enter a valid work email address.');
    setPasswordError(validPassword ? '' : 'Password must be at least 8 characters.');

    if (!validName || !validEmail || !validPassword) return;

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(name.trim(), email.trim(), password);
        showToast('Account created. Welcome to AutoFlow AI!');
      } else {
        await login(email.trim(), password, rememberMe);
        showToast('Signed in successfully.');
      }
      navigate('/', { replace: true });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setSubmitting(true);
    setFormError('');
    try {
      await loginDemo();
      showToast('Entered AutoFlow AI Sandbox Workspace', 'info');
      navigate('/', { replace: true });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = '/api/auth/google';
  };

  return (
    <main className="min-h-screen w-full bg-surface bg-aubergine-dots flex flex-col items-center justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-[420px] flex flex-col gap-6">
        {/* Brand Header (Matches Stitch Login Screen) */}
        <header className="flex flex-col items-center gap-2">
          <BrandLogo glow />
        </header>

        {/* Centered Auth Card (Matches Stitch Login Screen + Google OAuth) */}
        <article className="w-full rounded-lg bg-surface-container border border-primary/30 focus-within:border-primary p-6 sm:p-8 shadow-2xl transition-colors duration-150">
          <header className="mb-6 flex flex-col gap-1">
            <h1 className="font-headline font-semibold text-2xl text-on-surface-container">
              {mode === 'login' ? 'Sign in to your workspace' : 'Create your workspace'}
            </h1>
            <p className="font-body text-sm text-on-surface-variant">
              {mode === 'login'
                ? 'Automate Gmail summaries, interview scheduling, and to-do tasks.'
                : 'Set up your credentials to start automating Gmail workflows.'}
            </p>
          </header>

          {/* Google OAuth 2.0 Button */}
          <div className="flex flex-col gap-2.5 mb-5">
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded border border-outline bg-surface hover:bg-surface-container-high hover:border-primary/50 text-on-surface font-label font-medium text-sm transition-colors"
            >
              <GoogleIcon />
              <span>Continue with Google</span>
            </button>
            {!integrations.googleConfigured && (
              <p className="text-[11px] text-on-surface-variant text-center">
                Google OAuth keys not added in <code className="font-mono text-primary-tint">server/.env</code> yet — try Sandbox Demo below.
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-outline-subtle" />
            <span className="text-[11px] uppercase tracking-wider text-on-surface-variant">or</span>
            <div className="flex-1 h-px bg-outline-subtle" />
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-4 rounded border border-error/50 bg-error-container px-3.5 py-2.5 flex items-start gap-2 text-error-text text-xs leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-error" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {mode === 'register' && (
              <div className="flex flex-col gap-1.5">
                <div className="relative">
                  <input
                    id="name-input"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (nameError) setNameError('');
                    }}
                    placeholder=" "
                    className={`peer w-full rounded border bg-surface px-4 pt-5 pb-2 text-sm text-on-surface placeholder-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                      nameError ? 'border-error focus:border-primary' : 'border-outline focus:border-primary'
                    }`}
                  />
                  <label
                    htmlFor="name-input"
                    className={`pointer-events-none absolute left-4 top-2 origin-left font-label text-xs transition-all peer-placeholder-shown:translate-y-2 peer-placeholder-shown:scale-110 peer-placeholder-shown:text-on-surface-variant peer-focus:translate-y-0 peer-focus:scale-100 peer-focus:text-primary ${
                      nameError ? 'text-error-text' : 'text-primary-tint'
                    }`}
                  >
                    Full name
                  </label>
                </div>
                {nameError && (
                  <p className="flex items-center gap-1.5 text-xs text-error-text">
                    <AlertCircle className="w-3.5 h-3.5" /> {nameError}
                  </p>
                )}
              </div>
            )}

            {/* Floating-Label Email Input */}
            <div className="flex flex-col gap-1.5">
              <div className="relative">
                <input
                  id="email-input"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  placeholder=" "
                  aria-invalid={Boolean(emailError)}
                  className={`peer w-full rounded border bg-surface px-4 pt-5 pb-2 text-sm text-on-surface placeholder-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    emailError ? 'border-error focus:border-primary' : 'border-outline focus:border-primary'
                  }`}
                />
                <label
                  htmlFor="email-input"
                  className={`pointer-events-none absolute left-4 top-2 origin-left font-label text-xs transition-all peer-placeholder-shown:translate-y-2 peer-placeholder-shown:scale-110 peer-placeholder-shown:text-on-surface-variant peer-focus:translate-y-0 peer-focus:scale-100 peer-focus:text-primary ${
                    emailError ? 'text-error-text' : 'text-primary-tint'
                  }`}
                >
                  Work email
                </label>
              </div>
              {emailError && (
                <p role="alert" className="flex items-center gap-1.5 text-xs text-error-text">
                  <AlertCircle className="w-3.5 h-3.5" /> {emailError}
                </p>
              )}
            </div>

            {/* Floating-Label Password Input */}
            <div className="flex flex-col gap-2">
              <div className="relative">
                <input
                  id="password-input"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  placeholder=" "
                  aria-invalid={Boolean(passwordError)}
                  className={`peer w-full rounded border bg-surface pl-4 pr-12 pt-5 pb-2 text-sm text-on-surface placeholder-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                    passwordError ? 'border-error focus:border-primary' : 'border-outline focus:border-primary'
                  }`}
                />
                <label
                  htmlFor="password-input"
                  className={`pointer-events-none absolute left-4 top-2 origin-left font-label text-xs transition-all peer-placeholder-shown:translate-y-2 peer-placeholder-shown:scale-110 peer-placeholder-shown:text-on-surface-variant peer-focus:translate-y-0 peer-focus:scale-100 peer-focus:text-primary ${
                    passwordError ? 'text-error-text' : 'text-primary-tint'
                  }`}
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-8 h-8 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordError && (
                <p role="alert" className="flex items-center gap-1.5 text-xs text-error-text">
                  <AlertCircle className="w-3.5 h-3.5" /> {passwordError}
                </p>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-on-surface-variant">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded-sm border-outline bg-surface"
                    />
                    Keep me signed in
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      showToast('Use Demo Workspace or register a new local account in development.', 'info')
                    }
                    className="font-label text-xs font-medium text-primary-tint hover:text-primary transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary hover:bg-primary-hover text-on-primary font-label font-semibold text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <div className="mt-4 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-primary/35 bg-primary/10 hover:bg-primary/15 text-primary-tint font-label font-medium text-xs transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Continue with Demo Workspace (alex@autoflow.ai)
            </button>

            <p className="text-center text-xs text-on-surface-variant">
              {mode === 'login' ? (
                <>
                  New here?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setFormError('');
                    }}
                    className="text-primary-tint hover:text-primary font-medium"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setFormError('');
                    }}
                    className="text-primary-tint hover:text-primary font-medium"
                  >
                    Sign in instead
                  </button>
                </>
              )}
            </p>
          </div>

          <footer className="mt-5 pt-4 border-t border-outline-subtle flex items-center justify-center gap-1.5 text-on-surface-variant">
            <Lock className="w-3.5 h-3.5 text-primary-tint" />
            <span className="font-label text-[11px] font-medium">
              Protected by HTTP-only JWT cookies &amp; OAuth 2.0
            </span>
          </footer>
        </article>
      </div>
    </main>
  );
}
