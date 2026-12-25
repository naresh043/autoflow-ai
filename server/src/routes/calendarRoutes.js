const express = require('express');
const { getStore } = require('../data/store');
const { getPrimaryGoogleAccount } = require('../services/oauthService');
const {
  createCalendarEventWithReminders,
  deleteCalendarEvent,
} = require('../services/calendarService');

const router = express.Router();

router.get('/events', (req, res) => {
  const store = getStore();
  const items = [...store.calendarEvents].sort(
    (a, b) => new Date(a.startTime) - new Date(b.startTime)
  );
  return res.json({ items, total: items.length });
});

router.post('/events', async (req, res, next) => {
  try {
    const title = String(req.body?.title || '').trim();
    const startTime = req.body?.startTime;
    const endTime = req.body?.endTime;

    if (!title) return res.status(400).json({ error: 'Event title is required' });
    if (!startTime || Number.isNaN(Date.parse(startTime))) {
      return res.status(400).json({ error: 'Valid startTime is required' });
    }
    const resolvedEnd =
      endTime && !Number.isNaN(Date.parse(endTime))
        ? new Date(endTime).toISOString()
        : new Date(new Date(startTime).getTime() + 60 * 60 * 1000).toISOString();

    const account = getPrimaryGoogleAccount();
    const event = await createCalendarEventWithReminders(account, {
      title,
      description: String(req.body?.description || ''),
      location: String(req.body?.location || ''),
      organizer: String(req.body?.organizer || account?.email || ''),
      category: String(req.body?.category || 'interview'),
      startTime: new Date(startTime).toISOString(),
      endTime: resolvedEnd,
      reminders: req.body?.reminders,
    });
    return res.status(201).json({ event });
  } catch (err) {
    return next(err);
  }
});

router.delete('/events/:id', async (req, res, next) => {
  try {
    const account = getPrimaryGoogleAccount();
    const removed = await deleteCalendarEvent(account, req.params.id);
    if (!removed) return res.status(404).json({ error: 'Calendar event not found' });
    return res.json({ deleted: removed });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
