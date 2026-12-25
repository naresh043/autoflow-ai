const { getGoogle } = require('./googleClient');
const { getStore, saveStore, generateId } = require('../data/store');
const { getAuthenticatedClient } = require('./oauthService');

async function createCalendarEventWithReminders(account, payload) {
  const store = getStore();

  // Deduplicate by sourceEmailId so re-syncing never creates duplicate calendar events
  if (payload.sourceEmailId) {
    const existing = store.calendarEvents.find((e) => e.sourceEmailId === payload.sourceEmailId);
    if (existing) return existing;
  }

  const reminders = Array.isArray(payload.reminders) && payload.reminders.length > 0
    ? payload.reminders
    : [
        { method: 'email', minutes: store.settings.defaultEmailReminderMinutes ?? 1440 },
        { method: 'popup', minutes: store.settings.defaultPopupReminderMinutes ?? 30 },
      ];

  let googleEventId = null;
  let syncedToGoogle = false;

  const auth = getAuthenticatedClient(account);
  if (auth) {
    try {
      const google = getGoogle();
      const calendar = google.calendar({ version: 'v3', auth });
      const created = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: {
          summary: payload.title,
          description: payload.description || '',
          location: payload.location || '',
          start: { dateTime: payload.startTime },
          end: { dateTime: payload.endTime },
          reminders: {
            useDefault: false,
            overrides: reminders.map((r) => ({
              method: r.method === 'email' ? 'email' : 'popup',
              minutes: Math.max(5, Number(r.minutes) || 30),
            })),
          },
        },
      });
      googleEventId = created.data.id || null;
      syncedToGoogle = Boolean(googleEventId);
    } catch (err) {
      console.warn('[AutoFlow Calendar] Failed to sync event to Google Calendar:', err.message);
    }
  }

  const event = {
    id: generateId('evt'),
    sourceEmailId: payload.sourceEmailId || null,
    googleEventId,
    title: payload.title,
    description: payload.description || '',
    startTime: payload.startTime,
    endTime: payload.endTime,
    location: payload.location || '',
    organizer: payload.organizer || '',
    category: payload.category || 'interview',
    reminders,
    syncedToGoogle,
    createdAt: new Date().toISOString(),
  };

  store.calendarEvents.unshift(event);
  saveStore();
  return event;
}

async function deleteCalendarEvent(account, eventId) {
  const store = getStore();
  const idx = store.calendarEvents.findIndex((e) => e.id === eventId);
  if (idx === -1) return null;

  const [removed] = store.calendarEvents.splice(idx, 1);
  if (removed.googleEventId) {
    const auth = getAuthenticatedClient(account);
    if (auth) {
      try {
        const google = getGoogle();
        const calendar = google.calendar({ version: 'v3', auth });
        await calendar.events.delete({
          calendarId: 'primary',
          eventId: removed.googleEventId,
        });
      } catch (err) {
        console.warn('[AutoFlow Calendar] Google delete skipped:', err.message);
      }
    }
  }
  saveStore();
  return removed;
}

module.exports = {
  createCalendarEventWithReminders,
  deleteCalendarEvent,
};
