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
 * Decide what to do with one paused Fetch response.
 * Returns:
 *   { action: 'continue' }                      — pass the original response through
 *   { action: 'fulfill', body, contentType }     — replace it with stripped JSON
 * This function is pure: all network/debugger I/O stays in main.js.
 */
function processPlayerResponse({ url, headers, bodyBase64, hideAds } = {}) {
  if (!hideAds || !isPlayerResponseUrl(url) || !hasJsonContentType(headers)) {
    return { action: 'continue' };
  }
  if (typeof bodyBase64 !== 'string') return { action: 'continue' };
  const text = Buffer.from(bodyBase64, 'base64').toString('utf8');
  const data = parsePlayerResponse(text);
  if (!data) return { action: 'continue' };
  const stripped = stripAdPlacements(data);
  if (!stripped.changed) return { action: 'continue' };
  const json = JSON.stringify(stripped.data);
  if (Buffer.byteLength(json, 'utf8') > MAX_RESPONSE_BYTES) return { action: 'continue' };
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
