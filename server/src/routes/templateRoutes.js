const express = require('express');
const { getStore } = require('../data/store');

const router = express.Router();

router.get('/', (req, res) => {
  const store = getStore();
  return res.json({
    items: store.templates,
    total: store.templates.length,
  });
});

module.exports = router;
