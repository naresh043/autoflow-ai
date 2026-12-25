const express = require('express');
const { getStore, saveStore } = require('../data/store');
const { runInboxSync } = require('../services/automationWorker');
const { getPrimaryGoogleAccount } = require('../services/oauthService');
const { createGmailDraft } = require('../services/gmailService');

const router = express.Router();

router.get('/recent', (req, res, next) => {
  try {
    const store = getStore();
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const category = String(req.query.category || '').trim().toLowerCase();
    const query = String(req.query.q || '').trim().toLowerCase();

    let items = Array.isArray(store.emails) ? [...store.emails] : [];
    if (category && category !== 'all') {
      items = items.filter((m) => String(m.category || '').toLowerCase() === category);
    }
    if (query) {
      items = items.filter((m) =>
        `${m.fromName || ''} ${m.fromEmail || ''} ${m.subject || ''} ${m.summary || ''} ${m.actionTaken || ''}`
          .toLowerCase()
          .includes(query)
      );
    }

    return res.json({
      items: items.slice(0, limit),
      total: items.length,
      lastSyncAt: store.meta?.lastSyncAt || null,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/messages/:id', (req, res) => {
  const store = getStore();
  const email = store.emails.find((m) => m.id === req.params.id);
  if (!email) {
    return res.status(404).json({ error: 'Email not found' });
  }
  if (!email.isRead) {
    email.isRead = true;
    saveStore();
  }
  const linkedEvent = email.linkedEventId
    ? store.calendarEvents.find((e) => e.id === email.linkedEventId) || null
    : null;
  const linkedTask = email.linkedTaskId
    ? store.tasks.find((t) => t.id === email.linkedTaskId) || null
    : null;

  return res.json({ email, linkedEvent, linkedTask });
});

router.post('/messages/:id/draft', async (req, res) => {
  const store = getStore();
  const email = store.emails.find((m) => m.id === req.params.id);
  if (!email) {
    return res.status(404).json({ error: 'Email not found' });
  }
  const draftBody = String(req.body?.body || email.draftReply || '').trim();
  if (!draftBody) {
    return res.status(400).json({ error: 'Draft content cannot be empty' });
  }
  email.draftReply = draftBody;

  const account = getPrimaryGoogleAccount();
  let syncResult = { syncedToGoogle: false, draftId: null };
  if (account?.mode === 'live') {
    syncResult = await createGmailDraft(account, {
      to: email.fromEmail,
      subject: email.subject,
      body: draftBody,
    });
  }

  saveStore();
  return res.json({
    email,
    ...syncResult,
    note: store.settings.forceDraftOnly
      ? 'Saved as draft only (Force Draft Only safety gate is enabled).'
      : 'Draft updated.',
  });
});

router.post('/sync', async (req, res, next) => {
  try {
    const accountId = req.body?.accountId || null;
    const result = await runInboxSync(accountId);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
