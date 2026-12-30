'use strict';

// Thin bootstrap: all main-process logic lives in lib/*.js modules.
const fs = require('node:fs');
const path = require('node:path');
const { app, ipcMain, session } = require('electron');

const { createConfigStore } = require('./lib/config.js');
const { createPluginManager } = require('./lib/plugin-manager.js');
const {
  createMainWindow,
  installWindowShortcuts,
  registerIpcHandlers,
  createDiscordController,
  preloadPathFor
} = require('./lib/window.js');
const { installNetworkLayers, attachCdpBridge, applyRegionPrefCookies } = require('./lib/cdp-bridge.js');
const { registerUpdater } = require('./lib/updater-main.js');

const remoteDebugArg = process.argv.find((a) => a.startsWith('--remote-debugging-port='));
const remoteDebugPort = Number(process.env.YT_M3_REMOTE_DEBUG || (remoteDebugArg ? remoteDebugArg.split('=')[1] : ''));
if (Number.isInteger(remoteDebugPort) && remoteDebugPort > 0) {
  app.commandLine.appendSwitch('remote-debugging-port', String(remoteDebugPort));
}

// Pin the profile directory so every build (dev, portable, installed,
// renamed exe) shares ONE userData: cookies/logins/config survive updates.
// An explicit --user-data-dir (E2E/tests) still wins.
const explicitUserData = process.argv.some((a) => a.startsWith('--user-data-dir='));
if (!explicitUserData) {
  try {
    const pinned = path.join(app.getPath('appData'), 'yt-m3-desktop');
    const legacy = path.join(app.getPath('appData'), 'YT Mod M3');
    const pinnedCookies = path.join(pinned, 'Network', 'Cookies');
    const legacyCookies = path.join(legacy, 'Network', 'Cookies');
    if (!fs.existsSync(pinnedCookies) && fs.existsSync(legacyCookies)) {
      fs.cpSync(legacy, pinned, {
        recursive: true,
        filter: (src) => !/(^|[\\/])(lockfile|Singleton.*|Crashpad)$/.test(src)
      });
    }
    app.setPath('userData', pinned);
  } catch {}
}

// One instance per profile: a second launch (e.g. installer relaunching
// while the old app is still exiting) focuses the existing window instead
// of racing the same cookie/profile files.
const gotSingleInstanceLock = typeof app.requestSingleInstanceLock !== 'function' || app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const win = getWindow();
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
}

// Flush cookies to disk on quit so a following update/restart keeps login.
app.on('before-quit', () => {
  try {
    session.defaultSession?.cookies?.flushStore?.();
  } catch {}
});

const cfgPathFor = (userData) => path.join(userData, 'yt-mod-m3.json');

let mainWin = null;
let configStore = null;
let pluginManager = null;
let discord = null;

function getWindow() {
  return mainWin;
}

async function bootstrap() {
  const userData = app.getPath('userData');
  configStore = createConfigStore({
    cfgPath: cfgPathFor(userData),
    onChange: () => {}
  });
  pluginManager = createPluginManager({
    projectPluginsDir: path.join(__dirname, 'plugins'),
    userPluginsDir: path.join(userData, 'plugins'),
    getConfig: () => configStore.get(),
    setConfig: (next) => configStore.save(next)
  });
  discord = createDiscordController({ getConfig: () => configStore.get() });

  pluginManager.ensurePluginDirs();
  applyRegionPrefCookies(session, configStore.get().region);
  discord.sync();

  registerIpcHandlers({
    ipcMain,
    getWindow,
    configStore,
    pluginManager,
    onConfigApplied: () => discord.sync(),
    onDiscordActivity: (patch) => discord.setActivity(patch)
  });

  installNetworkLayers(session, () => configStore.get());

  // In-app update check (packaged installs only; dev tree is never replaced).
  if (app.isPackaged || process.env.YT_M3_TEST_UPDATE === '1') {
    const checkFn =
      process.env.YT_M3_TEST_UPDATE === '1'
        ? async () => ({ available: true, version: '9.9.9', downloadUrl: 'https://example.invalid/setup.exe', size: 1 })
        : undefined;
    const updater = registerUpdater({ ipc: ipcMain, getWindow, currentVersion: app.getVersion(), checkFn });
    const check = () => updater.checkNow().catch((err) => console.warn('[updater]', err?.message || err));
    setTimeout(check, 4000).unref?.();
    setInterval(check, 6 * 60 * 60 * 1000).unref?.();
  } else {
    ipcMain.handle('mod:checkUpdate', async () => ({ available: false, version: app.getVersion() }));
    ipcMain.handle('mod:installUpdate', async () => ({ ok: false, error: 'Запуск из исходников' }));
  }

  mainWin = createMainWindow({ preloadPath: preloadPathFor(__dirname) });
  installWindowShortcuts(mainWin);
  attachCdpBridge(mainWin, () => configStore.get());

  mainWin.loadURL('https://www.youtube.com');
  mainWin.webContents.once('dom-ready', () => {
    mainWin.webContents.send('mod:cfg', configStore.get());
    mainWin.webContents.send('mod:plugins', pluginManager.listPlugins());
  });
}

if (app.whenReady) {
  app
    .whenReady()
    .then(bootstrap)
    .catch((err) => {
      console.error(err);
      app.quit();
    });
}

app.on('will-quit', () => {
  if (discord) discord.close();
});
