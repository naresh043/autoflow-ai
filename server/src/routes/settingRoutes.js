const express = require('express');
const { config } = require('../config/config');
const { getStore, saveStore } = require('../data/store');
const { restartAutoSyncScheduler } = require('../services/automationWorker');

const router = express.Router();

router.get('/', (req, res) => {
  const store = getStore();
  return res.json({
    settings: store.settings,
    environment: {
      nodeEnv: config.nodeEnv,
      googleConfigured: config.google.isConfigured,
      aiConfigured: config.ai.isConfigured,
      aiModel: config.ai.isConfigured ? config.ai.model : 'rule-based-fallback',
      redirectUri: config.google.redirectUri,
    },
  });
});

router.patch('/', (req, res) => {
  const store = getStore();
  const s = store.settings;
  const body = req.body || {};

  if (typeof body.workspaceName === 'string' && body.workspaceName.trim()) {
    s.workspaceName = body.workspaceName.trim();
  }
  if (typeof body.organizationName === 'string' && body.organizationName.trim()) {
    s.organizationName = body.organizationName.trim();
  }
  if (['Formal', 'Friendly', 'Concise'].includes(body.aiTone)) {
    s.aiTone = body.aiTone;
  }
  if (typeof body.forceDraftOnly === 'boolean') s.forceDraftOnly = body.forceDraftOnly;
  if (typeof body.autoScheduleInterviews === 'boolean') s.autoScheduleInterviews = body.autoScheduleInterviews;
  if (typeof body.autoExtractTasks === 'boolean') s.autoExtractTasks = body.autoExtractTasks;
  if (typeof body.defaultEmailReminderMinutes === 'number') {
    s.defaultEmailReminderMinutes = Math.max(5, Math.min(10080, Math.round(body.defaultEmailReminderMinutes)));
  }
  if (typeof body.defaultPopupReminderMinutes === 'number') {
    s.defaultPopupReminderMinutes = Math.max(5, Math.min(1440, Math.round(body.defaultPopupReminderMinutes)));
  }
  if (typeof body.autoSyncEnabled === 'boolean') s.autoSyncEnabled = body.autoSyncEnabled;
  if (typeof body.autoSyncIntervalMinutes === 'number') {
    s.autoSyncIntervalMinutes = Math.max(1, Math.min(60, Math.round(body.autoSyncIntervalMinutes)));
  }

  saveStore();
  restartAutoSyncScheduler();

  return res.json({ settings: s });
});

module.exports = router;
