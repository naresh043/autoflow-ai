const crypto = require('crypto');
const express = require('express');
const { config } = require('../config/config');
const {
  getStore,
  saveStore,
  generateId,
  hashPassword,
  verifyPassword,
  encryptSecret,
  sanitizeUser,
  getInitials,
} = require('../data/store');
const {
  OAUTH_STATE_COOKIE_NAME,
  setSessionCookie,
  clearSessionCookie,
  attachUser,
} = require('../middleware/auth');
const { getAuthUrl, exchangeCodeForTokens } = require('../services/oauthService');

const router = express.Router();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get('/google', (req, res) => {
  if (!config.google.isConfigured) {
    return res.redirect(`${config.clientUrl}/login?oauthError=not_configured`);
  }
  const state = crypto.randomBytes(24).toString('hex');
  res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    maxAge: 10 * 60 * 1000,
    path: '/',
  });
  const url = getAuthUrl(state);
  return res.redirect(url);
});

router.get('/google/callback', async (req, res) => {
  const { code, state, error } = req.query;
  const savedState = req.cookies?.[OAUTH_STATE_COOKIE_NAME];
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, { path: '/' });

  if (error) {
    return res.redirect(`${config.clientUrl}/login?oauthError=${encodeURIComponent(String(error))}`);
  }
  if (!code || !state || !savedState || state !== savedState) {
    return res.redirect(`${config.clientUrl}/login?oauthError=invalid_state`);
  }

  try {
    const { tokens, profile } = await exchangeCodeForTokens(String(code));
    const store = getStore();
    const email = String(profile.email || '').toLowerCase();
    let user = store.users.find((u) => u.email.toLowerCase() === email);

    if (!user) {
      user = {
        id: generateId('usr'),
        name: profile.name || email.split('@')[0],
        email,
        role: 'Workspace Owner',
        provider: 'google',
        passwordHash: null,
        passwordSalt: null,
        avatarInitials: getInitials(profile.name || email),
        picture: profile.picture || null,
        googleConnected: true,
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
    } else {
      user.name = profile.name || user.name;
      user.picture = profile.picture || user.picture;
      user.googleConnected = true;
      user.avatarInitials = getInitials(user.name);
    }

    let account = store.connectedAccounts.find((a) => a.email.toLowerCase() === email);
    const encryptedTokens = encryptSecret(tokens);
    const grantedScopes = tokens.scope ? String(tokens.scope).split(' ') : config.google.scopes;

    if (!account) {
      account = {
        id: generateId('acc'),
        userId: user.id,
        email,
        provider: 'google',
        mode: 'live',
        status: 'connected',
        tokenHealth: 'valid',
        scopes: grantedScopes,
        encryptedTokens,
        connectedAt: new Date().toISOString(),
        lastSyncAt: null,
      };
      store.connectedAccounts.unshift(account);
    } else {
      account.userId = user.id;
      account.mode = 'live';
      account.status = 'connected';
      account.tokenHealth = 'valid';
      account.scopes = grantedScopes;
      account.encryptedTokens = encryptedTokens;
      account.connectedAt = new Date().toISOString();
    }

    saveStore();
    setSessionCookie(res, user.id, true);
    return res.redirect(`${config.clientUrl}/`);
  } catch (err) {
    console.error('[AutoFlow OAuth] Callback failed:', err.message);
    return res.redirect(`${config.clientUrl}/login?oauthError=exchange_failed`);
  }
});

router.post('/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const rememberMe = Boolean(req.body?.rememberMe);

  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Enter a valid work email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  const store = getStore();
  let user = store.users.find((u) => u.email.toLowerCase() === email);

  if (!user) {
    // Allow seamless onboarding in local dev by registering or explicitly matching
    return res.status(401).json({
      error: 'No account found with that email. Use "Create account" or "Continue with Demo Workspace".',
    });
  }

  if (user.provider === 'demo') {
    // Demo user accepts any 8+ char password for easy testing
    setSessionCookie(res, user.id, rememberMe);
    return res.json({ user: sanitizeUser(user) });
  }

  if (!user.passwordHash || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  setSessionCookie(res, user.id, rememberMe);
  return res.json({ user: sanitizeUser(user) });
});

router.post('/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (name.length < 2) {
    return res.status(400).json({ error: 'Enter your full name.' });
  }
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Enter a valid work email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  const store = getStore();
  if (store.users.some((u) => u.email.toLowerCase() === email)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const { hash, salt } = hashPassword(password);
  const user = {
    id: generateId('usr'),
    name,
    email,
    role: 'Workspace Admin',
    provider: 'local',
    passwordHash: hash,
    passwordSalt: salt,
    avatarInitials: getInitials(name),
    googleConnected: false,
    createdAt: new Date().toISOString(),
  };
  store.users.push(user);
  saveStore();

  setSessionCookie(res, user.id, true);
  return res.status(201).json({ user: sanitizeUser(user) });
});

router.post('/demo', (req, res) => {
  const store = getStore();
  let demoUser = store.users.find((u) => u.id === 'usr_demo_001');
  if (!demoUser) {
    demoUser = {
      id: 'usr_demo_001',
      name: 'Alex Mercer',
      email: 'alex@autoflow.ai',
      role: 'Workspace Admin',
      provider: 'demo',
      passwordHash: null,
      passwordSalt: null,
      avatarInitials: 'AM',
      googleConnected: false,
      createdAt: new Date().toISOString(),
    };
    store.users.push(demoUser);
    saveStore();
  }
  setSessionCookie(res, demoUser.id, true);
  return res.json({ user: sanitizeUser(demoUser) });
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  return res.json({ ok: true });
});

router.get('/me', attachUser, (req, res) => {
  const store = getStore();
  const primaryAccount =
    store.connectedAccounts.find((a) => a.mode === 'live' && a.status === 'connected') ||
    store.connectedAccounts.find((a) => a.status === 'connected') ||
    null;

  return res.json({
    authenticated: Boolean(req.safeUser),
    user: req.safeUser,
    integrations: {
      googleConfigured: config.google.isConfigured,
      aiConfigured: config.ai.isConfigured,
      mode: primaryAccount?.mode === 'live' ? 'live' : 'sandbox',
      tokenHealth: primaryAccount?.tokenHealth || 'missing',
      connectedCount: store.connectedAccounts.filter((a) => a.status === 'connected').length,
      lastSyncAt: store.meta.lastSyncAt,
    },
  });
});

module.exports = router;
