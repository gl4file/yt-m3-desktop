'use strict';

const AD_HOSTS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'pagead2.googlesyndication.com',
  'tpc.googlesyndication.com',
  'static.doubleclick.net',
  'adservice.google.com',
  'ads.youtube.com'
];

const AD_RESPONSE_KEYS = ['adPlacements', 'adSlots', 'playerAds'];
const MAX_RESPONSE_BYTES = 8 * 1024 * 1024;

function isAdHost(hostname) {
  if (!hostname) return false;
  const host = String(hostname).toLowerCase();
  return AD_HOSTS.some((adHost) => host === adHost || host.endsWith(`.${adHost}`));
}

function shouldBlockRequest(url, hideAds) {
  if (!hideAds) return false;
  try {
    return isAdHost(new URL(url).hostname);
  } catch {
    return false;
  }
}

function stripAdPlacements(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { data, changed: false };
  }
  let changed = false;
  const next = { ...data };
  for (const key of AD_RESPONSE_KEYS) {
    if (Array.isArray(next[key]) && next[key].length > 0) {
      next[key] = [];
      changed = true;
    }
  }
  return { data: next, changed };
}

function isPlayerResponseUrl(url) {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === 'www.youtube.com' &&
      parsed.pathname === '/youtubei/v1/player'
    );
  } catch {
    return false;
  }
}

function parsePlayerResponse(text) {
  if (typeof text !== 'string') return null;
  if (Buffer.byteLength(text, 'utf8') > MAX_RESPONSE_BYTES) return null;
  try {
    const data = JSON.parse(text);
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

function hasJsonContentType(headers) {
  if (!Array.isArray(headers)) return false;
  return headers.some((header) => {
    if (!header || typeof header.name !== 'string') return false;
    return (
      header.name.toLowerCase() === 'content-type' &&
      /application\/json/i.test(String(header.value || ''))
    );
  });
}

/**
 * Failure strategy for the player-response interception (see README/SECURITY):
 *  - wrong host/path, non-JSON, missing body, oversized or unparseable body:
 *    `continue` — the original YouTube response is delivered unchanged;
 *  - any unexpected CDP/parse/fulfil error in main.js: warn and continue.
 * Playback must never fail because the adblocker could not process a response.
 */
function processPlayerResponse({ url, headers, bodyBase64, hideAds, logger } = {}) {
  const warn = (message) => {
    try { logger?.(message); } catch {}
    try { if (logger?.warn) logger.warn(message); } catch {}
  };
  if (!hideAds || !isPlayerResponseUrl(url) || !hasJsonContentType(headers)) {
    return { action: 'continue' };
  }
  if (typeof bodyBase64 !== 'string') {
    warn('[adblock] player response without body; passing through');
    return { action: 'continue' };
  }
  const text = Buffer.from(bodyBase64, 'base64').toString('utf8');
  const data = parsePlayerResponse(text);
  if (!data) {
    warn('[adblock] unparseable/oversized player response; passing through unchanged');
    return { action: 'continue' };
  }
  const stripped = stripAdPlacements(data);
  if (!stripped.changed) return { action: 'continue' };
  const json = JSON.stringify(stripped.data);
  if (Buffer.byteLength(json, 'utf8') > MAX_RESPONSE_BYTES) {
    warn('[adblock] stripped player response exceeds size cap; passing through unchanged');
    return { action: 'continue' };
  }
  return { action: 'fulfill', body: json, contentType: 'application/json' };
}

module.exports = {
  AD_HOSTS,
  AD_RESPONSE_KEYS,
  MAX_RESPONSE_BYTES,
  isAdHost,
  shouldBlockRequest,
  stripAdPlacements,
  isPlayerResponseUrl,
  parsePlayerResponse,
  hasJsonContentType,
  processPlayerResponse
};
