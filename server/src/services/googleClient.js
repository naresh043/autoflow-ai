let cachedGoogle = null;

function getGoogle() {
  if (!cachedGoogle) {
    // Lazy-load googleapis so server startup stays fast (<300ms)
    cachedGoogle = require('googleapis').google;
  }
  return cachedGoogle;
}

module.exports = { getGoogle };
