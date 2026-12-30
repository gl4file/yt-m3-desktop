'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CFG_PATH = () => path.join(__dirname, '..', 'main.js');

function readMain() {
  return fs.readFileSync(CFG_PATH(), 'utf8');
}

test('main.js is a thin bootstrap (≤300 lines) delegating to lib modules', () => {
  const src = readMain();
  const lines = src.split(/\r?\n/).length;
  assert.ok(lines <= 300, `main.js has ${lines} lines`);
  assert.match(src, /require\('\.\/lib\/config\.js'\)/);
  assert.match(src, /require\('\.\/lib\/window\.js'\)/);
  assert.match(src, /require\('\.\/lib\/plugin-manager\.js'\)/);
  assert.match(src, /require\('\.\/lib\/cdp-bridge\.js'\)/);
});

test('main.js pins userData so updates keep the login profile', () => {
  const src = readMain();
  assert.match(src, /setPath\('userData'/);
  assert.match(src, /'yt-m3-desktop'/);
  assert.match(src, /requestSingleInstanceLock/);
  assert.match(src, /flushStore/);
});

test('updater launches the installer in silent --update mode', () => {
  const updater = fs.readFileSync(path.join(__dirname, '..', 'lib', 'updater-main.js'), 'utf8');
  assert.match(updater, /--update=\$\{updateDir\}/);
  const installer = fs.readFileSync(path.join(__dirname, '..', 'installer', 'main.js'), 'utf8');
  assert.match(installer, /waitForExeUnlocked/);
});

test('window module declares hardened webPreferences', () => {
  const libWindow = fs.readFileSync(path.join(__dirname, '..', 'lib', 'window.js'), 'utf8');
  assert.match(libWindow, /nodeIntegration: false/);
  assert.match(libWindow, /contextIsolation: true/);
  assert.match(libWindow, /sandbox: true/);
  assert.match(libWindow, /webSecurity: true/);
  assert.match(libWindow, /allowRunningInsecureContent: false/);
  assert.match(libWindow, /preload:/);
});

test('window module registers all IPC channels', () => {
  const libWindow = fs.readFileSync(path.join(__dirname, '..', 'lib', 'window.js'), 'utf8');
  for (const channel of [
    'mod:getCfg',
    'mod:getPlugins',
    'mod:grantPluginConsent',
    'mod:setPluginEnabled',
    'mod:openPluginsDir',
    'mod:setCfg',
    'mod:discordActivity'
  ]) {
    assert.ok(libWindow.includes(`'${channel}'`), `missing IPC channel ${channel}`);
  }
  assert.match(libWindow, /withErrorLogging/);
});

test('cdp bridge wraps handlers with error logging and fail-open decision', () => {
  const bridge = fs.readFileSync(path.join(__dirname, '..', 'lib', 'cdp-bridge.js'), 'utf8');
  assert.match(bridge, /function withErrorLogging/);
  assert.match(bridge, /console\.error/);
  assert.match(bridge, /return \{ error:/);
  assert.match(bridge, /processPlayerResponse/);
  assert.match(bridge, /Fetch\.getResponseBody/);
});

test('config store caches by mtime and invalidates on external change', () => {
  const { createConfigStore } = require('../lib/config.js');
  const os = require('node:os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yt-m3-cfg-'));
  try {
    const cfgPath = path.join(dir, 'yt-mod-m3.json');
    const store = createConfigStore({ cfgPath });
    assert.equal(store.get().theme, 'material-you');
    store.patch({ accent: '#123456' });
    assert.equal(store.get().accent, '#123456');
    // External edit with newer mtime is picked up.
    const edited = { ...store.get(), theme: 'default' };
    fs.writeFileSync(cfgPath, JSON.stringify(edited));
    const future = new Date(Date.now() + 5000);
    fs.utimesSync(cfgPath, future, future);
    assert.equal(store.get().theme, 'default');
    store.invalidate();
    assert.equal(store.get().theme, 'default');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('bootstrap failure quits the app instead of hanging', () => {
  const src = readMain();
  assert.match(src, /whenReady\(\)/);
  assert.match(src, /\.catch\(/);
  assert.match(src, /app\.quit\(\)/);
});
