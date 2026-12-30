'use strict';

const path = require('node:path');
const { BrowserWindow, session, shell } = require('electron');
const { createDiscordRpc } = require('./discord-rpc.js');
const { getValidRegionId } = require('./region.js');
const { withErrorLogging, applyRegionPrefCookies, attachCdpBridge } = require('./cdp-bridge.js');

function buildWebPreferences(preloadPath) {
  return {
    preload: preloadPath,
    nodeIntegration: false,
    contextIsolation: true,
    sandbox: true,
    webSecurity: true,
    allowRunningInsecureContent: false,
    devTools: true
  };
}

function createMainWindow({ preloadPath } = {}) {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    autoHideMenuBar: true,
    webPreferences: buildWebPreferences(preloadPath)
  });
  win.removeMenu();
  return win;
}

function installWindowShortcuts(win) {
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
      return;
    }
    const isDevTools = input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i');
    if (isDevTools) {
      event.preventDefault();
      if (win.webContents.isDevToolsOpened()) win.webContents.closeDevTools();
      else win.webContents.openDevTools({ mode: 'detach' });
    }
  });
  win.webContents.on('preload-error', (_, errPath, error) => {
    console.error('PRELOAD ERROR:', errPath, error);
  });
}

function registerIpcHandlers({
  ipcMain,
  getWindow,
  configStore,
  pluginManager,
  onConfigApplied,
  onDiscordActivity
} = {}) {
  if (!ipcMain || !configStore || !pluginManager)
    throw new Error('registerIpcHandlers requires ipcMain, configStore and pluginManager');
  const sendCfg = () => getWindow()?.webContents.send('mod:cfg', configStore.get());
  const sendPlugins = () => getWindow()?.webContents.send('mod:plugins', pluginManager.listPlugins());

  ipcMain.handle(
    'mod:getCfg',
    withErrorLogging('mod:getCfg', async () => configStore.get())
  );
  // Synchronous config read for preload: lets our CSS land in <head> before
  // YouTube's first paint (no red progress bar flash on boot).
  ipcMain.on('mod:getCfgSync', (event) => {
    event.returnValue = configStore.get();
  });
  ipcMain.handle(
    'mod:getPlugins',
    withErrorLogging('mod:getPlugins', async () => pluginManager.listPlugins())
  );
  ipcMain.handle(
    'mod:grantPluginConsent',
    withErrorLogging('mod:grantPluginConsent', async () => {
      const next = configStore.patch({ pluginConsent: true });
      sendCfg();
      return true;
    })
  );
  ipcMain.handle(
    'mod:setPluginEnabled',
    withErrorLogging('mod:setPluginEnabled', async (_event, payload = {}) => {
      const { id, enabled } = payload || {};
      const cfg = configStore.get();
      if (enabled && !cfg.pluginConsent) return pluginManager.listPlugins();
      configStore.patch({ pluginsEnabled: { [id]: Boolean(enabled) } });
      const plugins = pluginManager.listPlugins();
      getWindow()?.webContents.send('mod:plugins', plugins);
      return plugins;
    })
  );
  ipcMain.handle(
    'mod:openPluginsDir',
    withErrorLogging('mod:openPluginsDir', async (_event, target = 'project') => {
      const dir = target === 'user' ? pluginManager.userPluginsDir : pluginManager.projectPluginsDir;
      pluginManager.ensurePluginDirs();
      await shell.openPath(dir);
      return dir;
    })
  );

  ipcMain.on('mod:setCfg', (_event, patch = {}) => {
    const before = configStore.get();
    const nextRegion = getValidRegionId(patch?.region !== undefined ? patch.region : before.region);
    const regionChanged = nextRegion !== getValidRegionId(before.region);
    const next = configStore.patch(patch);
    sendCfg();
    if (onConfigApplied) onConfigApplied(next, { regionChanged });
    if (regionChanged) {
      applyRegionPrefCookies(session, next.region);
      getWindow()?.webContents.reload();
    }
  });

  ipcMain.on('mod:discordActivity', (_event, patch = {}) => {
    if (onDiscordActivity) onDiscordActivity(patch);
  });

  return { sendCfg, sendPlugins };
}

function createDiscordController({ getConfig } = {}) {
  let rpc = null;
  let rpcClientId = '';
  let activity = {
    details: 'YT Mod M3',
    state: 'Material You',
    timestamps: { start: Math.floor(Date.now() / 1000) }
  };
  const sync = () => {
    const cfg = getConfig ? getConfig() : {};
    const id = String(cfg.discordClientId || '').trim();
    if (!cfg.discordRpc || !/^\d{10,25}$/.test(id)) {
      if (rpc) {
        rpc.close();
        rpc = null;
        rpcClientId = '';
      }
      return;
    }
    if (!rpc || rpcClientId !== id) {
      if (rpc) rpc.close();
      rpcClientId = id;
      rpc = createDiscordRpc({ clientId: id });
    }
    rpc.setActivity(activity);
  };
  return {
    sync,
    setActivity(patch = {}) {
      const context = String(patch.state || '').slice(0, 80);
      activity = { ...activity, state: context || 'Material You' };
      sync();
    },
    close() {
      if (rpc) rpc.close();
      rpc = null;
    }
  };
}

function preloadPathFor(appDir) {
  return path.join(appDir, 'preload.bundle.js');
}

module.exports = {
  buildWebPreferences,
  createMainWindow,
  installWindowShortcuts,
  registerIpcHandlers,
  createDiscordController,
  preloadPathFor,
  BrowserWindow
};
