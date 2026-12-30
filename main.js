'use strict';

// Thin bootstrap: all main-process logic lives in lib/*.js modules.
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

const remoteDebugArg = process.argv.find((a) => a.startsWith('--remote-debugging-port='));
const remoteDebugPort = Number(process.env.YT_M3_REMOTE_DEBUG || (remoteDebugArg ? remoteDebugArg.split('=')[1] : ''));
if (Number.isInteger(remoteDebugPort) && remoteDebugPort > 0) {
  app.commandLine.appendSwitch('remote-debugging-port', String(remoteDebugPort));
}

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
