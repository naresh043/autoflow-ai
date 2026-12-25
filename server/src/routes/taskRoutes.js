const express = require('express');
const { getStore } = require('../data/store');
const { getPrimaryGoogleAccount } = require('../services/oauthService');
const {
  createTodoTask,
  updateTodoTask,
  deleteTodoTask,
} = require('../services/tasksService');

const router = express.Router();

router.get('/', (req, res) => {
  const store = getStore();
  const status = String(req.query.status || 'all').toLowerCase();
  const priority = String(req.query.priority || 'all').toLowerCase();

  let items = [...store.tasks];
  if (status === 'pending') items = items.filter((t) => !t.completed);
  if (status === 'completed') items = items.filter((t) => t.completed);
  if (['high', 'medium', 'low'].includes(priority)) {
    items = items.filter((t) => t.priority === priority);
  }

  return res.json({
    items,
    total: items.length,
    pendingCount: store.tasks.filter((t) => !t.completed).length,
    completedCount: store.tasks.filter((t) => t.completed).length,
  });
});

router.post('/', async (req, res, next) => {
  try {
    const title = String(req.body?.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Task title is required' });

    const account = getPrimaryGoogleAccount();
    const task = await createTodoTask(account, {
      title,
      notes: String(req.body?.notes || ''),
      priority: req.body?.priority || 'medium',
      dueDate: req.body?.dueDate ? new Date(req.body.dueDate).toISOString() : null,
    });
    return res.status(201).json({ task });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const account = getPrimaryGoogleAccount();
    const task = await updateTodoTask(account, req.params.id, req.body || {});
    if (!task) return res.status(404).json({ error: 'Task not found' });
    return res.json({ task });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const account = getPrimaryGoogleAccount();
    const removed = await deleteTodoTask(account, req.params.id);
    if (!removed) return res.status(404).json({ error: 'Task not found' });
    return res.json({ deleted: removed });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
