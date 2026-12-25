const { getGoogle } = require('./googleClient');
const { config } = require('../config/config');
const { getStore, saveStore, encryptSecret, decryptSecret } = require('../data/store');

function createOAuth2Client() {
  const google = getGoogle();
  return new google.auth.OAuth2(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri
  );
}

function getAuthUrl(state) {
  if (!config.google.isConfigured) {
    return null;
  }
  const client = createOAuth2Client();
  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: true,
    scope: config.google.scopes,
    state,
  });
}

async function exchangeCodeForTokens(code) {
  const client = createOAuth2Client();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  const google = getGoogle();
  const oauth2 = google.oauth2({ version: 'v2', auth: client });
  const profileRes = await oauth2.userinfo.get();
  return {
    tokens,
    profile: profileRes.data,
  };
}

function getPrimaryGoogleAccount() {
  const store = getStore();
  return (
    store.connectedAccounts.find((a) => a.mode === 'live' && a.status === 'connected' && a.encryptedTokens) ||
    store.connectedAccounts.find((a) => a.status === 'connected') ||
    null
  );
}

function getAuthenticatedClient(account) {
  if (!config.google.isConfigured || !account || account.mode !== 'live' || !account.encryptedTokens) {
    return null;
  }
  const tokens = decryptSecret(account.encryptedTokens);
  if (!tokens) return null;

  const client = createOAuth2Client();
  client.setCredentials(tokens);

  client.on('tokens', (newTokens) => {
    const store = getStore();
    const record = store.connectedAccounts.find((a) => a.id === account.id);
    if (!record) return;
    const merged = { ...tokens, ...newTokens };
    record.encryptedTokens = encryptSecret(merged);
    record.tokenHealth = 'valid';
    saveStore();
  });

  return client;
}

module.exports = {
  createOAuth2Client,
  getAuthUrl,
  exchangeCodeForTokens,
  getPrimaryGoogleAccount,
  getAuthenticatedClient,
};
