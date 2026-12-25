const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { config } = require('../config/config');
const { createSeedData } = require('./seedData');

const STORE_FILE = path.join(config.dataDir, 'store.json');

let memoryStore = null;

function ensureStoreLoaded() {
  if (memoryStore) return memoryStore;
  fs.mkdirSync(config.dataDir, { recursive: true });
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      memoryStore = JSON.parse(raw);
      return memoryStore;
    } catch (err) {
      console.warn('[AutoFlow Store] Could not parse existing store.json, re-seeding:', err.message);
    }
  }
  memoryStore = createSeedData();
  saveStore();
  return memoryStore;
}

function saveStore() {
  if (!memoryStore) return;
  fs.mkdirSync(config.dataDir, { recursive: true });
  const payload = JSON.stringify(memoryStore, null, 2);
  const tmpFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmpFile, payload, 'utf8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    // Fallback direct write handles transient Windows EPERM/EBUSY lock on rename
    try {
      fs.writeFileSync(STORE_FILE, payload, 'utf8');
    } catch (writeErr) {
      console.error('[AutoFlow Store] Failed to persist store.json:', writeErr.message);
    } finally {
      try {
        if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
      } catch {
        // ignore cleanup error
      }
    }
  }
}

function getStore() {
  return ensureStoreLoaded();
}

function generateId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

function verifyPassword(password, storedHash, storedSalt) {
  if (!password || !storedHash || !storedSalt) return false;
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function encryptSecret(obj) {
  if (!obj) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', config.encryptionKey, iv);
  const plaintext = JSON.stringify(obj);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSecret(payload) {
  if (!payload || typeof payload !== 'string') return null;
  const parts = payload.split(':');
  if (parts.length !== 3) return null;
  try {
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const ciphertext = Buffer.from(parts[2], 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', config.encryptionKey, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    return JSON.parse(decrypted);
  } catch (err) {
    console.warn('[AutoFlow Store] Token decryption failed:', err.message);
    return null;
  }
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || 'Workspace Member',
    provider: user.provider || 'local',
    avatarInitials: user.avatarInitials || getInitials(user.name || user.email),
    picture: user.picture || null,
    googleConnected: Boolean(user.googleConnected),
    createdAt: user.createdAt,
  };
}

function getInitials(text) {
  const parts = String(text || 'AF').trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

module.exports = {
  getStore,
  saveStore,
  generateId,
  hashPassword,
  verifyPassword,
  encryptSecret,
  decryptSecret,
  sanitizeUser,
  getInitials,
};
