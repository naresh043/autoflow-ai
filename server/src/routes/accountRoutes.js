const express = require('express');
const { config } = require('../config/config');
const { getStore, saveStore } = require('../data/store');

const router = express.Router();

function sanitizeAccount(a) {
  return {
    id: a.id,
    email: a.email,
    provider: a.provider,
    mode: a.mode,
    status: a.status,
    tokenHealth: a.tokenHealth,
    scopes: a.scopes,
    connectedAt: a.connectedAt,
    lastSyncAt: a.lastSyncAt,
  };
}

router.get('/', (req, res) => {
  const store = getStore();
  return res.json({
    items: store.connectedAccounts.map(sanitizeAccount),
    googleConfigured: config.google.isConfigured,
    requiredScopes: config.google.scopes,
    redirectUri: config.google.redirectUri,
  });
});

router.post('/:id/revoke', (req, res) => {
  const store = getStore();
  const account = store.connectedAccounts.find((a) => a.id === req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });

  account.status = 'revoked';
  account.tokenHealth = 'revoked';
  account.encryptedTokens = null;
  saveStore();
  return res.json({ account: sanitizeAccount(account) });
});

module.exports = router;
