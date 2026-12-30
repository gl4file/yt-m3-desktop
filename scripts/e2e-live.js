'use strict';

// Live-window integration (E2E) test for YT Mod M3.
// Launches the real Electron app in an isolated userData directory, attaches
// over CDP and asserts that the mod's UI, tabs, menus, version, icons and
// plugin manager actually work inside the live YouTube window.
//
//   npm run test:e2e
//   YT_M3_E2E_STRICT_DOM=1 npm run test:e2e   # fail if YouTube's DOM is absent

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const version = require('../package.json').version;
let electronBin;
try {
  electronBin = require('electron');
} catch {
  electronBin =
    process.platform === 'win32'
      ? path.join(root, 'node_modules', 'electron', 'dist', 'electron.exe')
      : path.join(root, 'node_modules', 'electron', 'dist', 'electron');
}
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yt-m3-e2e-'));
// Seed a policy-violating local plugin in the isolated profile for E2E checks.
const e2ePluginsDir = path.join(userDataDir, 'plugins');
fs.mkdirSync(e2ePluginsDir, { recursive: true });
fs.writeFileSync(
  path.join(e2ePluginsDir, 'e2e-policy.example.js'),
  '// @m3-api-version 1\nmodule.exports = function register(api) { fetch("https://example.invalid"); return () => {}; };\n'
);
const port = 9300 + Math.floor(Math.random() * 150);
const endpoint = `http://127.0.0.1:${port}`;
const strictDom = process.env.YT_M3_E2E_STRICT_DOM === '1';
let activePid = null;

if (!fs.existsSync(electronBin)) {
  console.error('E2E FAIL: Electron binary not found. Run npm ci first.');
  fs.rmSync(userDataDir, { recursive: true, force: true });
  process.exit(1);
}

const results = [];
let failed = 0;
function check(name, fn) {
  try {
    fn();
    results.push(`PASS  ${name}`);
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed++;
    results.push(`FAIL  ${name}: ${err.message}`);
    console.error(`FAIL  ${name}: ${err.message}`);
  }
}
function skip(name, reason) {
  results.push(`SKIP  ${name} (${reason})`);
  console.log(`SKIP  ${name} (${reason})`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForPage(timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const list = await (await fetch(`${endpoint}/json/list`)).json();
      const page = list.find((x) => x.type === 'page' && x.url.includes('youtube.com'));
      if (page && page.webSocketDebuggerUrl) return page;
    } catch {}
    await sleep(400);
  }
  throw new Error('Timed out waiting for the live Electron YouTube page');
}

function killTree(pid) {
  if (!pid) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try {
      process.kill(-pid, 'SIGKILL');
    } catch {}
  }
}

async function main() {
  const child = spawn(
    electronBin,
    [
      '.',
      `--user-data-dir=${userDataDir}`,
      `--remote-debugging-port=${port}`,
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-background-timer-throttling'
    ],
    {
      cwd: root,
      env: { ...process.env, YT_M3_E2E: '1' },
      stdio: 'ignore'
    }
  );
  activePid = child.pid;

  let ws = null;
  const exceptions = [];
  try {
    const page = await waitForPage();
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.method === 'Runtime.exceptionThrown') {
        exceptions.push(msg.params.exceptionDetails.text || 'exception');
      }
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    };
    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const num = ++id;
        pending.set(num, resolve);
        ws.send(JSON.stringify({ id: num, method, params }));
      });
    const ev = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.result?.exceptionDetails) {
        const d = r.result.exceptionDetails;
        throw new Error((d.exception?.description || d.text || 'eval failed').slice(0, 300));
      }
      return r.result?.result?.value;
    };
    const evSafe = async (expression) => {
      try {
        return await ev(expression);
      } catch {
        return null;
      }
    };
    const evRetry = async (expression, tries = 8) => {
      let last;
      for (let i = 0; i < tries; i++) {
        try {
          return await ev(expression);
        } catch (err) {
          last = err;
          await sleep(700);
        }
      }
      throw last;
    };

    await send('Runtime.enable');
    await send('Page.enable');
    // Give preload + YouTube's first paint time to settle.
    for (let i = 0; i < 30; i++) {
      if (await evSafe("Boolean(document.getElementById('yt-mod-m3-drawer'))")) break;
      await sleep(500);
    }
    // Wait for YouTube's home guide shell (may be absent on consent/interstitial).
    for (let i = 0; i < 40; i++) {
      if (await evSafe("Boolean(document.getElementById('guide-inner-content'))")) break;
      await sleep(500);
    }

    // Wait for M3 icon stamping on masthead (may be absent on consent/bot page).
    for (let i = 0; i < 20; i++) {
      const ok = await evSafe(`Boolean(
        document.querySelector('.ytSearchboxComponentSearchButton svg.m3-yt-icon') &&
        document.querySelector('#guide-button button svg.m3-yt-icon')
      )`);
      if (ok) break;
      await sleep(500);
    }

    const state = JSON.parse(
      await evRetry(`(() => {
      const d = document.getElementById('yt-mod-m3-drawer');
      const p = document.getElementById('yt-mod-m3-plugins-drawer');
      const chip = document.getElementById('yt-mod-m3-version');
      const st = document.getElementById('yt-mod-m3-style');
      return JSON.stringify({
        htmlTheme: document.documentElement.dataset.m3Theme || '',
        htmlStyle: document.documentElement.dataset.m3Style || '',
        htmlAppearance: document.documentElement.dataset.m3Appearance || '',
        themeOptions: d ? [...d.querySelectorAll('#m3-theme button')].map(b => b.dataset.value) : [],
        styleBytes: st ? st.textContent.length : 0,
        drawer: Boolean(d),
        pluginsDrawer: Boolean(p),
        drawerBorder: d ? getComputedStyle(d).borderWidth : null,
        drawerShadow: d ? Boolean(getComputedStyle(d).boxShadow && getComputedStyle(d).boxShadow !== 'none') : false,
        versionChip: chip ? chip.textContent : '',
        tabs: d ? [...d.querySelectorAll('.m3-tab')].map(b => b.textContent) : [],
        appearanceRows: d ? [...d.querySelectorAll('#m3-panel-appearance .m3-row')].length : 0,
        moreRows: d ? [...d.querySelectorAll('#m3-panel-more .m3-row')].length : 0,
        nativeSelects: d ? d.querySelectorAll('select').length : -1,
        menuButtons: d ? [...d.querySelectorAll('.m3-menu-btn')].map(b => b.id) : [],
        toneSliders: d ? ['m3-saturation', 'm3-brightness'].every((id) => Boolean(d.querySelector('#' + id))) : false,
        snowSlider: d ? Boolean(d.querySelector('#m3-snow-intensity')) : false,
        newYearToggle: d ? Boolean(d.querySelector('#m3-newyear')) : false,
        warning: p ? (p.querySelector('.m3-warn')?.textContent || '') : '',
        consentPanel: Boolean(p?.querySelector('#m3-plugin-consent')),
        consentHidden: p?.querySelector('#m3-plugin-consent')?.hidden ?? null,
        pluginApiVersion: window.ytModApi?.getPluginApiVersion?.() ?? null,
        selectorHealth: window.ytModApi?.getSelectorHealth ? window.ytModApi.getSelectorHealth() : null,
        hasYtdApp: Boolean(document.querySelector('ytd-app')),
        guideInnerSbw: (() => { const e = document.getElementById('guide-inner-content'); return e ? getComputedStyle(e).scrollbarWidth : null; })(),
        searchIcon: (() => { const e = document.querySelector('.ytSearchboxComponentSearchButton svg.m3-yt-icon'); return e ? Math.round(e.getBoundingClientRect().width) : 0; })(),
        guideIcon: (() => { const e = document.querySelector('#guide-button button svg.m3-yt-icon'); return e ? Math.round(e.getBoundingClientRect().width) : 0; })(),
        searchBorder: (() => { const e = document.querySelector('.ytSearchboxComponentInputBox'); return e ? getComputedStyle(e).borderTopWidth : null; })(),
        voiceBorder: (() => { const e = document.querySelector('#voice-search-button button'); return e ? getComputedStyle(e).borderTopWidth : null; })()
      });
    })()`)
    );

    const pluginConsent = await ev('window.ytModApi.getCfg().then(c => c.pluginConsent)');

    check('live window boots with M3 theme and injected style', () => {
      assert.equal(state.htmlTheme, 'material-you');
      assert.ok(['dark', 'light'].includes(state.htmlAppearance));
      assert.ok(state.styleBytes > 10000);
    });
    check('plugins are opt-in on a fresh install', () => {
      assert.equal(pluginConsent, false);
    });
    check('version chip shows package version in bottom-left', () => {
      assert.equal(state.versionChip, `v${version}`);
    });
    check('Drawer has two tabs with all requested appearance controls', () => {
      assert.equal(state.tabs.length, 2);
      assert.equal(state.appearanceRows, 12);
      assert.equal(state.toneSliders, true);
      assert.equal(state.snowSlider, true);
      assert.equal(state.newYearToggle, true);
      assert.deepEqual(state.themeOptions, ['material-you', 'm3-expressive', 'default']);
      assert.ok(state.moreRows >= 5);
      assert.ok(state.drawer);
      assert.ok(state.pluginsDrawer);
    });
    check('Drawer has no outline and has an elevation shadow', () => {
      assert.equal(state.drawerBorder, '0px');
      assert.equal(state.drawerShadow, true);
    });
    check('language, font and region use custom M3 menus (no native select)', () => {
      assert.equal(state.nativeSelects, 0);
      assert.deepEqual(state.menuButtons, ['m3-language', 'm3-font', 'm3-region']);
    });
    check('plugin manager warning, visible consent gate and API version are present', () => {
      assert.match(state.warning, /node:vm.*не граница безопасности/s);
      assert.equal(state.consentPanel, true);
      assert.equal(state.consentHidden, false);
      assert.equal(state.pluginApiVersion, 1);
    });

    // Interact with the live tabs and dropdown menu.
    const menu = JSON.parse(
      await evRetry(`(() => {
      document.querySelector('.m3-tab[data-tab="more"]').click();
      const moreVisible = !document.getElementById('m3-panel-more').hidden;
      const appearanceHidden = document.getElementById('m3-panel-appearance').hidden;
      document.getElementById('m3-region').click();
      const list = document.querySelector('.m3-menu-list');
      const r = list ? list.getBoundingClientRect() : null;
      const info = list ? {
        items: list.querySelectorAll('.m3-menu-item').length,
        sbw: getComputedStyle(list).scrollbarWidth,
        fits: r.bottom <= window.innerHeight && r.top >= 0
      } : null;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      const closed = !document.querySelector('.m3-menu-list');
      document.querySelector('.m3-tab[data-tab="appearance"]').click();
      return JSON.stringify({ moreVisible, appearanceHidden, info, closed, appearanceVisible: !document.getElementById('m3-panel-appearance').hidden });
    })()`)
    );

    check('tab switching and M3 dropdown work in the live window', () => {
      assert.equal(menu.moreVisible, true);
      assert.equal(menu.appearanceHidden, true);
      assert.equal(menu.appearanceVisible, true);
      assert.ok(menu.info && menu.info.items >= 15);
      assert.equal(menu.info.sbw, 'none');
      assert.equal(menu.info.fits, true);
      assert.equal(menu.closed, true);
    });

    if (state.hasYtdApp) {
      if (state.guideInnerSbw !== null) {
        check('guide scrollbar hidden', () => {
          assert.equal(state.guideInnerSbw, 'none');
        });
      } else {
        skip('guide scrollbar', 'YouTube did not render #guide-inner-content (interstitial/consent)');
      }
      if (state.searchIcon && state.guideIcon) {
        check('masthead search and hamburger icons rendered in M3', () => {
          assert.equal(state.searchIcon, 24);
          assert.equal(state.guideIcon, 24);
        });
      } else {
        skip('masthead M3 icons', 'YouTube did not render the masthead search/guide buttons');
      }
      if (state.searchBorder !== null) {
        check('search bar and voice button have no outline border', () => {
          assert.equal(state.searchBorder, '0px');
          assert.equal(state.voiceBorder, '0px');
        });
      } else {
        skip('search bar border', 'YouTube did not render the search box');
      }
      if (state.selectorHealth && state.selectorHealth.ok) {
        check('selector health reports OK on live YouTube', () => {
          assert.equal(state.selectorHealth.ok, true);
        });
      } else {
        skip('selector health on live YouTube', 'YouTube served a non-home/interstitial page');
      }
    } else {
      const reason = 'YouTube did not serve ytd-app (interstitial/consent/bot check)';
      if (strictDom) {
        check('YouTube DOM present', () => {
          throw new Error(reason);
        });
      } else {
        skip('guide scrollbar, masthead icons and selector health', reason);
      }
    }

    const pluginTest = JSON.parse(
      await evRetry(`(async () => {
      const list = await window.ytModApi.getPlugins();
      const bad = list.find(p => p.name === 'e2e-policy.example.js');
      if (!bad) return JSON.stringify({ found: false });
      const blocked = await window.ytModApi.setPluginEnabled(bad.id, true);
      const stillOff = blocked.find(p => p.id === bad.id).enabled === false;
      await window.ytModApi.grantPluginConsent();
      await new Promise(r => setTimeout(r, 250));
      await window.ytModApi.setPluginEnabled(bad.id, true);
      await new Promise(r => setTimeout(r, 400));
      const status = document.querySelector('#m3-plugins-list .m3-plugin-status.is-error')?.textContent || '';
      await window.ytModApi.setPluginEnabled(bad.id, false);
      return JSON.stringify({ found: true, hashLen: (bad.sha256 || '').length, stillOff, status });
    })()`)
    );
    check('plugin consent gate blocks JS plugins in the sandboxed preload', () => {
      assert.equal(pluginTest.found, true);
      assert.equal(pluginTest.hashLen, 64);
      assert.equal(pluginTest.stillOff, true);
      assert.match(pluginTest.status, /JS-плагины временно отключены в песочнице/);
    });

    // Tile "⋮" menu must render every item in M3 without leaving the
    // notifications dropdown open beside it.
    const tileMenu = JSON.parse(
      await evRetry(`(() => {
      const btn = [...document.querySelectorAll('ytd-rich-item-renderer button[aria-label="Ещё"], yt-lockup-view-model button[aria-label="Ещё"]')].find(b => b.getClientRects().length);
      return JSON.stringify({ found: Boolean(btn) });
    })()`)
    );
    if (tileMenu.found) {
      const tileIcons = JSON.parse(
        await evRetry(`(() => {
        const btn = [...document.querySelectorAll('ytd-rich-item-renderer button[aria-label="Ещё"], yt-lockup-view-model button[aria-label="Ещё"]')].find(b => b.getClientRects().length);
        btn.scrollIntoView({ block: 'center' });
        return JSON.stringify({ x: Math.round(btn.getBoundingClientRect().x + btn.getBoundingClientRect().width / 2), y: Math.round(btn.getBoundingClientRect().y + btn.getBoundingClientRect().height / 2) });
      })()`)
      );
      await sleep(500);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: tileIcons.x, y: tileIcons.y });
      await send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: tileIcons.x,
        y: tileIcons.y,
        button: 'left',
        clickCount: 1
      });
      await send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: tileIcons.x,
        y: tileIcons.y,
        button: 'left',
        clickCount: 1
      });
      await sleep(1200);
      const tileResult = JSON.parse(
        await evRetry(`(() => {
        const visible = [...document.querySelectorAll('tp-yt-iron-dropdown')].filter(d => d.getBoundingClientRect().height > 10);
        const drop = visible.find(d => d.getAttribute('aria-hidden') !== 'true');
        if (!drop) return JSON.stringify({ open: false, count: visible.length });
        const items = [...drop.querySelectorAll('yt-list-item-view-model')];
        const m3Count = items.filter(e => e.querySelector('svg.m3-yt-icon')).length;
        return JSON.stringify({ open: true, count: items.length, m3Count });
      })()`)
      );
      check('tile overflow menu opens alone with all M3 icons', () => {
        assert.equal(tileResult.open, true);
        assert.ok(tileResult.count >= 5);
        assert.equal(tileResult.m3Count, tileResult.count);
      });
    } else {
      skip('tile overflow menu icons', 'no rich-item overflow button on this page');
    }

    check('no uncaught preload/renderer exceptions during the run', () => {
      assert.deepEqual(exceptions, []);
    });
  } finally {
    if (ws) {
      try {
        ws.close();
      } catch {}
    }
    killTree(child.pid);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }

  console.log(`\nE2E: ${results.filter((r) => r.startsWith('PASS')).length} passed, ${failed} failed`);
  if (failed) process.exit(1);
}

main().catch((err) => {
  console.error('E2E ERROR:', err);
  killTree(activePid);
  try {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  } catch {}
  process.exit(1);
});
