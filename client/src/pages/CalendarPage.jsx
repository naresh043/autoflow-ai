import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Bell, MapPin, Plus, Trash2, ExternalLink, X } from 'lucide-react';
import AppShell from '../components/AppShell';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { formatEventDate, formatReminder } from '../lib/utils';

export default function CalendarPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [emailReminder, setEmailReminder] = useState(1440);
  const [popupReminder, setPopupReminder] = useState(30);

  const loadEvents = useCallback(async () => {
    try {
      const res = await api.get('/api/calendar/events');
      setEvents(res.items || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleAddEvent = async (e) => {
    e.preventDefault();
    if (!title.trim() || !startTime) return;
    try {
      await api.post('/api/calendar/events', {
        title: title.trim(),
        startTime: new Date(startTime).toISOString(),
        location: location.trim(),
        description: description.trim(),
        reminders: [
          { method: 'email', minutes: Number(emailReminder) || 1440 },
          { method: 'popup', minutes: Number(popupReminder) || 30 },
        ],
      });
      showToast('Calendar event & reminders created');
      setModalOpen(false);
      setTitle('');
      setStartTime('');
      setLocation('');
      setDescription('');
      loadEvents();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (evt) => {
    try {
      await api.delete(`/api/calendar/events/${evt.id}`);
      setEvents((prev) => prev.filter((item) => item.id !== evt.id));
      showToast('Event removed');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <AppShell
      title="Calendar & Reminders"
      subtitle="Interview invitations are automatically added here with email and popup reminders."
      onAfterSync={loadEvents}
      headerActions={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded bg-primary hover:bg-primary-hover text-on-primary font-label font-semibold text-xs sm:text-sm transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Event</span>
        </button>
      }
    >
      {loading ? (
        <div className="rounded-md bg-surface-container border border-outline p-10 text-center text-sm text-on-surface-variant">
          Loading scheduled events...
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-md bg-surface-container border border-outline p-12 text-center flex flex-col items-center gap-2">
          <CalendarClock className="w-8 h-8 text-primary-tint" />
          <p className="text-sm text-on-surface">No interviews scheduled yet.</p>
          <p className="text-xs text-on-surface-variant">
            Click <strong>Sync Inbox</strong> to detect new interview invites or add one manually.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((evt) => (
            <article
              key={evt.id}
              className="rounded-md bg-surface-container border border-outline hover:border-primary/40 p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                      evt.syncedToGoogle
                        ? 'bg-success/15 text-success'
                        : 'bg-primary/15 text-primary-tint'
                    }`}
                  >
                    {evt.syncedToGoogle ? 'Synced to Google Calendar' : 'Local / Sandbox'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(evt)}
                    aria-label={`Delete ${evt.title}`}
                    className="p-1.5 rounded text-on-surface-variant hover:text-error-text hover:bg-error-container/50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="font-headline font-semibold text-base text-on-surface-container">
                  {evt.title}
                </h3>
                <p className="text-sm font-medium text-primary-tint tabular-nums">
                  {formatEventDate(evt.startTime)}
                </p>
                {evt.description && (
                  <p className="text-xs text-on-surface-variant leading-relaxed whitespace-pre-line">
                    {evt.description}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2.5 pt-3 border-t border-outline-subtle">
                {evt.location && (
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                    <MapPin className="w-3.5 h-3.5 shrink-0 text-primary-tint" />
                    {evt.location.startsWith('http') ? (
                      <a
                        href={evt.location}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:text-primary-hover truncate"
                      >
                        {evt.location} <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="truncate">{evt.location}</span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {(evt.reminders || []).map((r, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-outline text-[11px] text-on-surface"
                    >
                      <Bell className="w-3 h-3 text-primary-tint" />
                      {formatReminder(r)}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-surface-container border border-outline shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline">
              <h2 className="font-headline font-semibold text-lg text-on-surface-container">
                Schedule Interview / Event
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 inline-flex items-center justify-center rounded border border-outline text-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddEvent} className="p-5 flex flex-col gap-3.5">
              <div>
                <label className="block text-xs text-on-surface-variant mb-1">Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Interview: Backend Round"
                  className="w-full rounded border border-outline bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-on-surface-variant mb-1">Date &amp; Time</label>
                <input
                  required
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded border border-outline bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-on-surface-variant mb-1">Meeting Link / Location</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full rounded border border-outline bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-on-surface-variant mb-1">Email Reminder (min)</label>
                  <input
                    type="number"
                    min="5"
                    value={emailReminder}
                    onChange={(e) => setEmailReminder(e.target.value)}
                    className="w-full rounded border border-outline bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-on-surface-variant mb-1">Popup Reminder (min)</label>
                  <input
                    type="number"
                    min="5"
                    value={popupReminder}
                    onChange={(e) => setPopupReminder(e.target.value)}
                    className="w-full rounded border border-outline bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-on-surface-variant mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded border border-outline bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded border border-outline text-sm text-on-surface-variant"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-primary hover:bg-primary-hover text-on-primary font-label font-semibold text-sm"
                >
                  Save Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
