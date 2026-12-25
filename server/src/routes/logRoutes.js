const express = require('express');
const { getStore } = require('../data/store');

const router = express.Router();

router.get('/', (req, res) => {
  const store = getStore();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const status = String(req.query.status || 'all').toLowerCase();
  const query = String(req.query.query || '').trim().toLowerCase();

  let items = [...store.logs];
  if (status && status !== 'all') {
    items = items.filter((l) => l.status.toLowerCase() === status);
  }
  if (query) {
    items = items.filter((l) =>
      `${l.workflowName} ${l.sourceSender} ${l.subject} ${l.actionOutput} ${l.error || ''}`
        .toLowerCase()
        .includes(query)
    );
  }

  const total = items.length;
  const start = (page - 1) * limit;
  const paged = items.slice(start, start + limit);

  return res.json({
    items: paged,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

module.exports = router;
