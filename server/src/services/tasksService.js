const { getGoogle } = require('./googleClient');
const { getStore, saveStore, generateId } = require('../data/store');
const { getAuthenticatedClient } = require('./oauthService');

async function createTodoTask(account, payload) {
  const store = getStore();

  // Deduplicate by sourceEmailId so re-syncing never duplicates tasks
  if (payload.sourceEmailId) {
    const existing = store.tasks.find((t) => t.sourceEmailId === payload.sourceEmailId);
    if (existing) return existing;
  }

  let googleTaskId = null;
  let syncedToGoogle = false;

  const auth = getAuthenticatedClient(account);
  if (auth) {
    try {
      const google = getGoogle();
      const tasksApi = google.tasks({ version: 'v1', auth });
      const created = await tasksApi.tasks.insert({
        tasklist: '@default',
        requestBody: {
          title: payload.title,
          notes: payload.notes || '',
          due: payload.dueDate ? new Date(payload.dueDate).toISOString() : undefined,
        },
      });
      googleTaskId = created.data.id || null;
      syncedToGoogle = Boolean(googleTaskId);
    } catch (err) {
      console.warn('[AutoFlow Tasks] Failed to sync task to Google Tasks:', err.message);
    }
  }

  const task = {
    id: generateId('tsk'),
    sourceEmailId: payload.sourceEmailId || null,
    googleTaskId,
    title: payload.title,
    notes: payload.notes || '',
    priority: ['high', 'medium', 'low'].includes(payload.priority) ? payload.priority : 'medium',
    dueDate: payload.dueDate || null,
    completed: false,
    syncedToGoogle,
    createdAt: new Date().toISOString(),
  };

  store.tasks.unshift(task);
  saveStore();
  return task;
}

async function updateTodoTask(account, taskId, updates) {
  const store = getStore();
  const task = store.tasks.find((t) => t.id === taskId);
  if (!task) return null;

  if (typeof updates.title === 'string' && updates.title.trim()) task.title = updates.title.trim();
  if (typeof updates.notes === 'string') task.notes = updates.notes;
  if (['high', 'medium', 'low'].includes(updates.priority)) task.priority = updates.priority;
  if (updates.dueDate !== undefined) task.dueDate = updates.dueDate || null;
  if (typeof updates.completed === 'boolean') task.completed = updates.completed;

  if (task.googleTaskId) {
    const auth = getAuthenticatedClient(account);
    if (auth) {
      try {
        const google = getGoogle();
        const tasksApi = google.tasks({ version: 'v1', auth });
        await tasksApi.tasks.patch({
          tasklist: '@default',
          task: task.googleTaskId,
          requestBody: {
            title: task.title,
            notes: task.notes,
            status: task.completed ? 'completed' : 'needsAction',
          },
        });
      } catch (err) {
        console.warn('[AutoFlow Tasks] Google patch skipped:', err.message);
      }
    }
  }

  saveStore();
  return task;
}

async function deleteTodoTask(account, taskId) {
  const store = getStore();
  const idx = store.tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) return null;
  const [removed] = store.tasks.splice(idx, 1);

  if (removed.googleTaskId) {
    const auth = getAuthenticatedClient(account);
    if (auth) {
      try {
        const google = getGoogle();
        const tasksApi = google.tasks({ version: 'v1', auth });
        await tasksApi.tasks.delete({
          tasklist: '@default',
          task: removed.googleTaskId,
        });
      } catch (err) {
        console.warn('[AutoFlow Tasks] Google delete skipped:', err.message);
      }
    }
  }

  saveStore();
  return removed;
}

module.exports = {
  createTodoTask,
  updateTodoTask,
  deleteTodoTask,
};
