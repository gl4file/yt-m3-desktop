'use strict';

// Registry health check. Offline: verifies every required selector has at
// least one fallback and all selectors are syntactically plausible. When the
// mod runs with YT_M3_REMOTE_DEBUG, also queries live selectorHealth().

const {
  SELECTORS,
  SELECTOR_FALLBACKS,
  REQUIRED_SELECTOR_GROUPS,
  selectorFor,
  selectorHealth
} = require('../lib/selectors.js');

let failures = 0;
const required = new Set([
  ...REQUIRED_SELECTOR_GROUPS.home,
  ...REQUIRED_SELECTOR_GROUPS.watch
]);

for (const key of required) {
  const selector = selectorFor(key);
  if (!SELECTORS[key]) {
    console.error(`MISSING PRIMARY: ${key}`);
    failures++;
    continue;
  }
  if (!(SELECTOR_FALLBACKS[key] || []).length) {
    console.error(`NO FALLBACK for required selector: ${key}`);
    failures++;
  } else {
    console.log(`OK ${key}: ${selector}`);
  }
}

for (const [key, list] of Object.entries(SELECTOR_FALLBACKS)) {
  if (!SELECTORS[key]) {
    console.error(`ORPHAN FALLBACK: ${key}`);
    failures++;
  }
  if (list.some((s) => !s || typeof s !== 'string')) {
    console.error(`INVALID FALLBACK: ${key}`);
    failures++;
  }
}

async function liveCheck() {
  const port = Number(process.env.YT_M3_REMOTE_DEBUG || 0);
  if (!port || !Number.isInteger(port) || port <= 0) return;
  try {
    const res = await fetch(`http://127.0.0.1:${port}/json/list`);
    const targets = await res.json();
    const page = targets.find((x) => x.type === 'page' && x.url.includes('youtube.com'));
    if (!page) return;
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });
    const health = await new Promise((resolve) => {
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.id === 1) resolve(m.result?.result?.value);
      };
      ws.send(JSON.stringify({
        id: 1,
        method: 'Runtime.evaluate',
        params: { expression: 'window.ytModApi && window.ytModApi.getSelectorHealth()', returnByValue: true }
      }));
    });
    ws.close();
    if (!health) return;
    console.log('LIVE:', JSON.stringify(health));
    if (!health.ok) failures++;
  } catch (err) {
    console.log('LIVE SKIP:', err?.message || err);
  }
}

liveCheck().then(() => {
  if (failures) {
    console.error(`SMOKE SELECTORS FAILED (${failures})`);
    process.exit(1);
  }
  console.log('SMOKE SELECTORS OK');
});
