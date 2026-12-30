'use strict';

const {
  AD_HOSTS,
  hasJsonContentType,
  isPlayerResponseUrl,
  processPlayerResponse,
  shouldBlockRequest
} = require('./adblock.js');
const { applyRegionPref, getValidRegionId, regionLanguage, withRegionBody, withRegionParams } = require('./region.js');

function withErrorLogging(name, fn) {
  return async (...args) => {
    try {
      return await fn(...args);
    } catch (err) {
      console.error(`[ipc] ${name} failed:`, err);
      return { error: err?.message || String(err) };
    }
  };
}

async function applyRegionPrefCookies(sessionObj, region) {
  try {
    const store = sessionObj.defaultSession;
    const list = await store.cookies.get({ url: 'https://www.youtube.com', name: 'PREF' });
    const existing = list && list[0] ? list[0].value : '';
    const next = applyRegionPref(existing, region);
    if (next === existing) return;
    if (!next) {
      await store.cookies.remove('https://www.youtube.com', 'PREF');
    } else {
      await store.cookies.set({
        url: 'https://www.youtube.com',
        domain: '.youtube.com',
        name: 'PREF',
        value: next,
        path: '/',
        secure: true,
        sameSite: 'no_restriction'
      });
    }
  } catch (err) {
    console.error('REGION COOKIE ERROR:', err);
  }
}

function installNetworkLayers(sessionObj, getConfig) {
  try {
    sessionObj.defaultSession.webRequest.onBeforeSendHeaders(
      { urls: ['*://www.youtube.com/*'] },
      (details, callback) => {
        const lang = regionLanguage(getConfig().region);
        if (lang && details.requestHeaders) {
          details.requestHeaders['Accept-Language'] = lang;
        }
        callback({ requestHeaders: details.requestHeaders });
      }
    );
  } catch (err) {
    console.error('REGION HEADER ERROR:', err);
  }

  try {
    sessionObj.defaultSession.webRequest.onBeforeRequest(
      { urls: AD_HOSTS.map((h) => `*://${h}/*`).concat(AD_HOSTS.map((h) => `*://*.${h}/*`)) },
      (details, callback) => {
        callback({ cancel: shouldBlockRequest(details.url, getConfig().hideAds) });
      }
    );
  } catch (err) {
    console.error('ADBLOCK SETUP ERROR:', err);
  }
}

function attachCdpBridge(win, getConfig) {
  if (!win || win.isDestroyed()) return () => {};
  const dbg = win.webContents.debugger;
  if (dbg.isAttached()) return () => {};
  try {
    dbg.attach('1.3');
  } catch {
    return () => {};
  }

  const onMessage = async (_event, method, params) => {
    if (method !== 'Fetch.requestPaused' || !params) return;
    const { requestId, responseStatusCode, request, responseHeaders } = params;
    const continueRequest = (extra = {}) =>
      dbg.sendCommand('Fetch.continueRequest', { requestId, ...extra }).catch(() => {});
    const cfg = getConfig();

    if (params.requestStage === 'Request') {
      const region = getValidRegionId(cfg.region);
      if (region && request) {
        const url = withRegionParams(request.url, region);
        let postData = request.postData;
        if (postData) {
          try {
            postData = withRegionBody(postData, region);
          } catch {}
        }
        await continueRequest({ url, postData });
      } else {
        await continueRequest();
      }
      return;
    }

    if (!cfg.hideAds) {
      await continueRequest();
      return;
    }
    if (!request || !isPlayerResponseUrl(request.url)) {
      await continueRequest();
      return;
    }
    if (!hasJsonContentType(responseHeaders)) {
      await continueRequest();
      return;
    }
    try {
      const resp = await dbg.sendCommand('Fetch.getResponseBody', { requestId });
      const bodyBase64 = resp.base64Encoded ? resp.body : Buffer.from(resp.body || '', 'utf8').toString('base64');
      const decision = processPlayerResponse({
        url: request.url,
        headers: responseHeaders,
        bodyBase64,
        hideAds: cfg.hideAds,
        logger: { warn: (m) => console.warn(m) }
      });
      if (decision.action !== 'fulfill') {
        await continueRequest();
        return;
      }
      await dbg.sendCommand('Fetch.fulfillRequest', {
        requestId,
        responseCode: responseStatusCode || 200,
        responseHeaders: [
          { name: 'Content-Type', value: decision.contentType },
          { name: 'Content-Length', value: String(Buffer.byteLength(decision.body, 'utf8')) }
        ],
        body: Buffer.from(decision.body, 'utf8').toString('base64')
      });
    } catch (err) {
      console.warn('[adblock] player interception failed; passing through original response:', err?.message || err);
      await continueRequest();
    }
  };

  dbg.on('message', onMessage);
  dbg
    .sendCommand('Fetch.enable', {
      patterns: [
        { urlPattern: 'https://www.youtube.com/youtubei/v1/*', requestStage: 'Request' },
        { urlPattern: 'https://www.youtube.com/youtubei/v1/player*', requestStage: 'Response' }
      ]
    })
    .catch(() => {});

  const reattach = () => setTimeout(() => attachCdpBridge(win, getConfig), 300);
  win.webContents.on('devtools-closed', reattach);
  return () => {
    try {
      dbg.removeListener('message', onMessage);
    } catch {}
    try {
      win.webContents.removeListener('devtools-closed', reattach);
    } catch {}
  };
}

module.exports = {
  withErrorLogging,
  applyRegionPrefCookies,
  installNetworkLayers,
  attachCdpBridge
};
