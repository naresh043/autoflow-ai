const express = require('express');
const { getStore, saveStore, generateId } = require('../data/store');

const router = express.Router();

router.get('/', (req, res) => {
  const store = getStore();
  const status = String(req.query.status || 'all').toLowerCase();
  let items = [...store.workflows];
  if (status === 'active') items = items.filter((w) => w.active);
  if (status === 'inactive') items = items.filter((w) => !w.active);
  return res.json({ items, total: items.length });
});

router.post('/', (req, res) => {
  const store = getStore();
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Workflow name is required' });

  const workflow = {
    id: generateId('wf'),
    name,
    description: String(req.body?.description || '').trim(),
    triggerType: String(req.body?.triggerType || 'keyword'),
    triggerRule: String(req.body?.triggerRule || req.body?.triggerValue || 'Incoming email').trim(),
    triggerValue: String(req.body?.triggerValue || '').trim(),
    accountEmail: String(req.body?.accountEmail || req.safeUser?.email || 'alex@autoflow.ai').trim(),
    actions: Array.isArray(req.body?.actions) && req.body.actions.length > 0
      ? req.body.actions
      : ['summarize'],
    executionCount: 0,
    lastRunAt: null,
    active: req.body?.active !== false,
    createdAt: new Date().toISOString(),
  };

  store.workflows.unshift(workflow);
  saveStore();
  return res.status(201).json({ workflow });
});

router.patch('/:id', (req, res) => {
  const store = getStore();
  const workflow = store.workflows.find((w) => w.id === req.params.id);
  if (!workflow) return res.status(404).json({ error: 'Workflow not found' });

  const allowed = ['name', 'description', 'triggerType', 'triggerRule', 'triggerValue', 'accountEmail', 'actions', 'active'];
  for (const key of allowed) {
    if (req.body?.[key] !== undefined) {
      workflow[key] = req.body[key];
    }
  }
  saveStore();
  return res.json({ workflow });
});

router.post('/:id/clone', (req, res) => {
  const store = getStore();
  const source = store.workflows.find((w) => w.id === req.params.id);
  if (!source) return res.status(404).json({ error: 'Workflow not found' });

  const clone = {
    ...source,
    id: generateId('wf'),
    name: `${source.name} (Copy)`,
    executionCount: 0,
    lastRunAt: null,
    active: false,
    createdAt: new Date().toISOString(),
  };
  store.workflows.unshift(clone);
  saveStore();
  return res.status(201).json({ workflow: clone });
});

router.delete('/:id', (req, res) => {
  const store = getStore();
  const idx = store.workflows.findIndex((w) => w.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Workflow not found' });

  const [deleted] = store.workflows.splice(idx, 1);
  saveStore();
  return res.json({ deleted });
});

module.exports = router;
