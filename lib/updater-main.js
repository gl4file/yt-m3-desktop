'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { app, ipcMain, shell } = require('electron');
const { withErrorLogging } = require('./cdp-bridge.js');
const { checkLatestRelease, downloadFile, cleanupOldUpdates } = require('./updater.js');

const INSTALL_DIR = path.join(
  process.env.LOCALAPPDATA || path.join(app.getPath('appData'), '..', 'Local'),
  'Programs',
  'YT Mod M3'
);
const UPDATE_TMP = path.join(os.tmpdir(), 'yt-m3-updates');

function launchInstaller(exePath, updateDir) {
  const args = updateDir ? [`--update=${updateDir}`] : [];
  const child = spawn(exePath, args, { detached: true, stdio: 'ignore', windowsHide: false });
  child.unref();
  return true;
}

function registerUpdater({
  ipc,
  getWindow,
  currentVersion,
  checkFn = checkLatestRelease,
  downloadFn = downloadFile
} = {}) {
  const bus = ipc || ipcMain;
  const send = (channel, data) => getWindow()?.webContents.send(channel, data);
  let lastResult = null;
  let inFlight = false;

  const checkNow = async () => {
    if (inFlight) return lastResult || { available: false, version: currentVersion };
    inFlight = true;
    try {
      lastResult = await checkFn({ currentVersion });
      if (lastResult.available) send('mod:updateAvailable', lastResult);
      return lastResult;
    } finally {
      inFlight = false;
    }
  };

  bus.handle('mod:checkUpdate', withErrorLogging('mod:checkUpdate', checkNow));

  bus.handle(
    'mod:installUpdate',
    withErrorLogging('mod:installUpdate', async () => {
      if (!lastResult?.downloadUrl) {
        lastResult = await checkFn({ currentVersion });
      }
      if (!lastResult?.available || !lastResult.downloadUrl) {
        return { ok: false, error: 'Нет доступных обновлений' };
      }
      fs.mkdirSync(UPDATE_TMP, { recursive: true });
      cleanupOldUpdates(UPDATE_TMP);
      const file = path.join(UPDATE_TMP, `yt-m3-update-${Date.now()}-${lastResult.version}.exe`);
      await downloadFn(lastResult.downloadUrl, file, {
        onProgress: (pct) => send('mod:updateProgress', { pct, version: lastResult.version })
      });
      send('mod:updateProgress', { pct: 100, version: lastResult.version });
      const installDir = process.defaultApp ? INSTALL_DIR : path.dirname(process.execPath);
      launchInstaller(file, installDir);
      app.quit();
      return { ok: true, version: lastResult.version };
    })
  );

  bus.handle(
    'mod:openReleases',
    withErrorLogging('mod:openReleases', async () => {
      await shell.openExternal('https://github.com/gl4file/yt-m3-desktop/releases');
      return true;
    })
  );

  return { getInstallDir: () => INSTALL_DIR, checkNow };
}

module.exports = { INSTALL_DIR, UPDATE_TMP, launchInstaller, registerUpdater };
