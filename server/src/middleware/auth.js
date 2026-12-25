const jwt = require('jsonwebtoken');
const { config } = require('../config/config');
const { getStore, sanitizeUser } = require('../data/store');

const SESSION_COOKIE_NAME = 'autoflow_session';
const OAUTH_STATE_COOKIE_NAME = 'autoflow_oauth_state';

function createSessionToken(userId, rememberMe = false) {
  return jwt.sign({ sub: userId }, config.sessionSecret, {
    expiresIn: rememberMe ? '30d' : '7d',
  });
}

function setSessionCookie(res, userId, rememberMe = false) {
  const token = createSessionToken(userId, rememberMe);
  const maxAgeMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    maxAge: maxAgeMs,
    path: '/',
  });
  return token;
}

function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    path: '/',
  });
}

function getUserFromRequest(req) {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const token = cookieToken || bearerToken;
  if (!token) return null;

  try {
    const payload = jwt.verify(token, config.sessionSecret);
    const store = getStore();
    return store.users.find((u) => u.id === payload.sub) || null;
  } catch {
    return null;
  }
}

function attachUser(req, res, next) {
  const user = getUserFromRequest(req);
  req.user = user;
  req.safeUser = sanitizeUser(user);
  next();
}

function requireAuth(req, res, next) {
  const user = req.user || getUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  req.user = user;
  req.safeUser = sanitizeUser(user);
  return next();
}

module.exports = {
  SESSION_COOKIE_NAME,
  OAUTH_STATE_COOKIE_NAME,
  setSessionCookie,
  clearSessionCookie,
  attachUser,
  requireAuth,
};
