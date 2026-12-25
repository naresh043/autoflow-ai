const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, '../../data');
const KEY_FILE = path.join(DATA_DIR, '.encryption-key');

function isConfiguredValue(value) {
  if (!value) return false;
  const trimmed = String(value).trim();
  if (!trimmed) return false;
  return !trimmed.startsWith('your_') && !trimmed.startsWith('replace_with_');
}

function resolveSessionSecret() {
  const envSecret = process.env.SESSION_SECRET || process.env.JWT_SECRET;
  if (isConfiguredValue(envSecret)) return envSecret.trim();

  if (isProduction) {
    throw new Error('SESSION_SECRET environment variable must be set in production.');
  }

  // Persist a random local dev secret inside gitignored data/ so sessions survive nodemon restarts
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const secretFile = path.join(DATA_DIR, '.dev-session-secret');
  if (fs.existsSync(secretFile)) {
    const saved = fs.readFileSync(secretFile, 'utf8').trim();
    if (saved.length >= 32) return saved;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretFile, generated, { mode: 0o600 });
  return generated;
}

function resolveEncryptionKey(sessionSecret) {
  if (isConfiguredValue(process.env.ENCRYPTION_KEY)) {
    return crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY.trim()).digest();
  }
  if (isConfiguredValue(process.env.SESSION_SECRET || process.env.JWT_SECRET)) {
    return crypto.createHash('sha256').update(sessionSecret).digest();
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(KEY_FILE)) {
    const buf = Buffer.from(fs.readFileSync(KEY_FILE, 'utf8').trim(), 'hex');
    if (buf.length === 32) return buf;
  }
  const key = crypto.randomBytes(32);
  fs.writeFileSync(KEY_FILE, key.toString('hex'), { mode: 0o600 });
  return key;
}

const port = Number(process.env.PORT) || 5000;
const clientUrl = (process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || 'http://localhost:5173').replace(/\/+$/, '');
const googleClientId = isConfiguredValue(process.env.GOOGLE_CLIENT_ID) ? process.env.GOOGLE_CLIENT_ID.trim() : '';
const googleClientSecret = isConfiguredValue(process.env.GOOGLE_CLIENT_SECRET) ? process.env.GOOGLE_CLIENT_SECRET.trim() : '';
const googleRedirectUri = (process.env.GOOGLE_REDIRECT_URI || `http://localhost:${port}/api/auth/google/callback`).trim();
const geminiApiKey = isConfiguredValue(process.env.GEMINI_API_KEY || process.env.AI_API_KEY)
  ? (process.env.GEMINI_API_KEY || process.env.AI_API_KEY).trim()
  : '';
const geminiModel = (process.env.GEMINI_MODEL || 'gemini-2.0-flash').trim();
const sessionSecret = resolveSessionSecret();
const encryptionKey = resolveEncryptionKey(sessionSecret);

const GOOGLE_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/tasks',
];

const config = {
  port,
  nodeEnv: NODE_ENV,
  isProduction,
  dataDir: DATA_DIR,
  clientUrl,
  sessionSecret,
  encryptionKey,
  google: {
    clientId: googleClientId,
    clientSecret: googleClientSecret,
    redirectUri: googleRedirectUri,
    scopes: GOOGLE_SCOPES,
    isConfigured: Boolean(googleClientId && googleClientSecret),
  },
  ai: {
    apiKey: geminiApiKey,
    model: geminiModel,
    isConfigured: Boolean(geminiApiKey),
  },
  autoSyncIntervalMinutes: Math.max(0, Number(process.env.AUTO_SYNC_INTERVAL_MINUTES) || 0),
};

function logStartupDiagnostics() {
  if (!isConfiguredValue(process.env.SESSION_SECRET || process.env.JWT_SECRET)) {
    console.warn('[AutoFlow Config] SESSION_SECRET not set in server/.env — using local dev key in server/data/.dev-session-secret');
  }
  if (!config.google.isConfigured) {
    console.warn('[AutoFlow Config] GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET not set — Gmail, Calendar, and Tasks are running in Sandbox/Mock Mode. Fill server/.env to enable live Google APIs.');
  }
  if (!config.ai.isConfigured) {
    console.warn('[AutoFlow Config] GEMINI_API_KEY / AI_API_KEY not set — AI summarization and classification are using the built-in smart rule-based analyzer.');
  }
}

module.exports = {
  config,
  logStartupDiagnostics,
};
