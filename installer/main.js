const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const remoteDebugPort = Number(process.env.YT_M3_REMOTE_DEBUG || 0);
if (Number.isInteger(remoteDebugPort) && remoteDebugPort > 0) {
  app.commandLine.appendSwitch('remote-debugging-port', String(remoteDebugPort));
}

const APP_NAME = 'YT Mod M3';
const DEFAULT_DIR = path.join(
  process.env.LOCALAPPDATA || path.join(app.getPath('appData'), '..', 'Local'),
  'Programs',
  APP_NAME
);
const UNINSTALLING = process.argv.includes('--uninstall');
const UPDATE_DIR = (process.argv.find((a) => a.startsWith('--update=')) || '').slice('--update='.length) || null;

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 760,
    height: 600,
    minWidth: 680,
    minHeight: 540,
    frame: false,
    backgroundColor: '#0c1424',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    resizable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => {
    win = null;
  });
}

function shortcutPaths(mode) {
  const desktop =
    mode === 'all' ? path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'Desktop') : app.getPath('desktop');
  const startMenu =
    mode === 'all'
      ? path.join(process.env.PROGRAMDATA || 'C:\\ProgramData', 'Microsoft', 'Windows', 'Start Menu', 'Programs')
      : path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs');
  return {
    desktop: path.join(desktop, 'YT Mod M3.lnk'),
    menu: path.join(startMenu, APP_NAME, 'YT Mod M3.lnk'),
    uninstall: path.join(startMenu, APP_NAME, 'Удалить YT Mod M3.lnk')
  };
}

function runPowerShell(script) {
  return new Promise((resolve, reject) => {
    const file = path.join(os.tmpdir(), `yt-m3-setup-${Date.now()}.ps1`);
    // Windows PowerShell 5.1 assumes ANSI without a BOM and breaks on Cyrillic
    // paths; write UTF-8 BOM so the script parses correctly.
    fs.writeFileSync(file, '\ufeff' + String(script), 'utf8');
    const child = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file], {
      windowsHide: true
    });
    let err = '';
    child.stderr.on('data', (d) => {
      err += d.toString();
    });
    child.on('error', reject);
    child.on('close', (code) => {
      try {
        fs.unlinkSync(file);
      } catch {}
      if (code === 0) resolve();
      else reject(new Error(err || `PowerShell exit ${code}`));
    });
  });
}

function psQuote(s) {
  return String(s).replace(/'/g, "''");
}

function shortcutScript(paths, targetDir) {
  const exe = path.join(targetDir, 'YT Mod M3.exe');
  const icon = path.join(targetDir, 'icon.ico');
  const uninstallBat = path.join(targetDir, 'uninstall.cmd');
  const mk = (linkPath, targetPath) =>
    `$s = $ws.CreateShortcut('${psQuote(linkPath)}'); $s.TargetPath = '${psQuote(targetPath)}'; $s.WorkingDirectory = '${psQuote(path.dirname(targetPath))}'; $s.IconLocation = '${psQuote(icon)},0'; $s.Save()`;
  return [
    '$ErrorActionPreference = "Stop"',
    '$ws = New-Object -ComObject WScript.Shell',
    ...Object.values(paths).map(
      (p) => `New-Item -ItemType Directory -Force -Path '${psQuote(path.dirname(p))}' | Out-Null`
    ),
    mk(paths.desktop, exe),
    mk(paths.menu, exe),
    mk(paths.uninstall, uninstallBat)
  ].join('\r\n');
}

function verifyShortcuts(paths) {
  const missing = [];
  for (const p of Object.values(paths)) {
    if (!fs.existsSync(p)) missing.push(p);
  }
  return missing;
}

async function createShortcuts(targetDir, mode) {
  const paths = shortcutPaths(mode);
  await fsp.mkdir(path.dirname(paths.menu), { recursive: true });
  await runPowerShell(shortcutScript(paths, targetDir));
  const missing = verifyShortcuts(paths);
  if (missing.length > 0) {
    throw new Error(`Не удалось создать ярлыки: ${missing.join('; ')}`);
  }
}

async function createDesktopShortcut(targetDir) {
  const paths = shortcutPaths('user');
  await tryCreateShortcut(paths.desktop, path.join(targetDir, 'YT Mod M3.exe'), targetDir);
  if (!fs.existsSync(paths.desktop)) {
    throw new Error(`Не удалось создать ярлык на рабочем столе: ${paths.desktop}`);
  }
}

async function tryCreateShortcut(linkPath, targetPath, workingDir) {
  const script = [
    '$ErrorActionPreference = "Stop"',
    '$ws = New-Object -ComObject WScript.Shell',
    `New-Item -ItemType Directory -Force -Path '${psQuote(path.dirname(linkPath))}' | Out-Null`,
    `$s = $ws.CreateShortcut('${psQuote(linkPath)}')`,
    `$s.TargetPath = '${psQuote(targetPath)}'`,
    `$s.WorkingDirectory = '${psQuote(workingDir)}'`,
    `$s.IconLocation = '${psQuote(path.join(workingDir, 'icon.ico'))},0'`,
    '$s.Save()'
  ].join('\r\n');
  await runPowerShell(script);
}

async function removeShortcuts(mode) {
  const paths = shortcutPaths(mode);
  for (const p of Object.values(paths)) {
    try {
      await fsp.unlink(p);
    } catch {}
  }
  try {
    await fsp.rmdir(path.dirname(paths.menu));
  } catch {}
}

async function copyDir(src, dst, onProgress) {
  await fsp.mkdir(dst, { recursive: true });
  const entries = await fsp.readdir(src, { withFileTypes: true });
  const total = entries.reduce((sum, entry) => sum + (entry.isDirectory() ? 1 : 1), 0);
  let done = 0;
  for (const entry of entries) {
    const from = path.join(src, entry.name);
    const to = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      await copyDir(from, to, null);
    } else {
      let copied = false;
      for (let attempt = 0; attempt < 6 && !copied; attempt++) {
        try {
          try {
            await fsp.link(from, to);
          } catch (e) {
            if (e && (e.code === 'EEXIST' || e.code === 'EPERM' || e.code === 'EBUSY')) {
              await fsp.copyFile(from, to);
            } else {
              throw e;
            }
          }
          copied = true;
        } catch (e) {
          if (attempt === 5) throw e;
          await new Promise((r) => setTimeout(r, 600));
        }
      }
    }
    done++;
    if (onProgress) onProgress(done, Math.max(1, total));
  }
}

async function waitForExeUnlocked(exe, timeoutMs = 20000) {
  if (!exe || !fs.existsSync(exe)) return true;
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const fd = fs.openSync(exe, 'r+');
      fs.closeSync(fd);
      return true;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  return false;
}

async function doInstall(targetDir, mode, emit) {
  const payload = path.join(process.resourcesPath, 'payload');
  const iconSrc = path.join(process.resourcesPath, 'icon.ico');
  if (!fs.existsSync(path.join(payload, 'YT Mod M3.exe'))) {
    throw new Error('Не найдены файлы приложения в пакете установщика.');
  }
  emit('progress', { pct: 5, label: 'Подготовка папки…' });
  // Never copy over a running app: wait for it to exit (update flow) or
  // stop with a clear message (manual install). Copying over a live exe
  // corrupts files and can discard the browser profile (logout).
  const targetExe = path.join(targetDir, 'YT Mod M3.exe');
  const unlocked = await waitForExeUnlocked(targetExe, UPDATE_DIR ? 20000 : 6000);
  if (fs.existsSync(targetExe) && !unlocked) {
    throw new Error(
      'Приложение YT Mod M3 сейчас запущено. Закройте его и запустите установку снова — так ваш профиль и вход в аккаунт сохранятся.'
    );
  }
  await fsp.mkdir(targetDir, { recursive: true });
  emit('progress', { pct: 12, label: 'Копирование приложения…' });
  await copyDir(payload, targetDir, (done, total) => {
    emit('progress', {
      pct: 12 + Math.round((done / Math.max(1, total)) * 70),
      label: `Копирование файлов: ${done}/${total}`
    });
  });
  const iconDst = path.join(targetDir, 'icon.ico');
  try {
    await fsp.copyFile(iconSrc, iconDst);
  } catch {}
  if (!fs.existsSync(iconDst)) {
    throw new Error('Не найден файл иконки приложения.');
  }
  emit('progress', { pct: 86, label: 'Создание ярлыков…' });
  const uninstallBat = path.join(targetDir, 'uninstall.cmd');
  await fsp.writeFile(
    uninstallBat,
    [
      '@echo off',
      'powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Sleep -Seconds 1; Remove-Item -LiteralPath \'' +
        targetDir.replace(/'/g, "''") +
        '\' -Recurse -Force -ErrorAction SilentlyContinue"'
    ].join('\r\n'),
    'utf8'
  );
  try {
    await createShortcuts(targetDir, mode);
  } catch (e) {
    emit('warn', `Ярлыки не созданы: ${e.message}`);
  }
  await createDesktopShortcut(targetDir);
  emit('progress', { pct: 100, label: 'Установка завершена' });
}

async function doUninstall(emit) {
  emit('progress', { pct: 30, label: 'Удаление ярлыков…' });
  await removeShortcuts('user');
  await removeShortcuts('all');
  emit('progress', { pct: 70, label: 'Удаление файлов…' });
  try {
    await fsp.rm(DEFAULT_DIR, { recursive: true, force: true });
  } catch {}
  emit('progress', { pct: 100, label: 'Удалено' });
}

ipcMain.handle('setup:iconPath', () =>
  app.isPackaged ? path.join(process.resourcesPath, 'icon.ico') : path.join(__dirname, '..', 'build', 'icon.png')
);

ipcMain.handle('setup:info', () => ({
  version: app.getVersion(),
  defaultDir: DEFAULT_DIR,
  uninstalling: UNINSTALLING,
  installed: fs.existsSync(path.join(DEFAULT_DIR, 'YT Mod M3.exe'))
}));

ipcMain.handle('setup:chooseDir', async () => {
  const res = await dialog.showOpenDialog(win, {
    title: 'Папка установки YT Mod M3',
    defaultPath: DEFAULT_DIR,
    properties: ['openDirectory', 'createDirectory']
  });
  return res.canceled ? null : res.filePaths[0];
});

ipcMain.on('setup:start', async (_e, { targetDir, mode }) => {
  const emit = (channel, data) => {
    if (win && !win.isDestroyed()) win.webContents.send(channel, data);
  };
  try {
    await doInstall(targetDir || DEFAULT_DIR, mode || 'user', emit);
    emit('done', { ok: true, targetDir: targetDir || DEFAULT_DIR });
  } catch (err) {
    emit('done', { ok: false, error: String(err?.message || err) });
  }
});

ipcMain.on('setup:uninstall', async () => {
  const emit = (channel, data) => {
    if (win && !win.isDestroyed()) win.webContents.send(channel, data);
  };
  try {
    await doUninstall(emit);
    emit('done', { ok: true, uninstalled: true });
  } catch (err) {
    emit('done', { ok: false, error: String(err?.message || err) });
  }
});

ipcMain.on('setup:launch', (_e, targetDir) => {
  const exe = path.join(targetDir || DEFAULT_DIR, 'YT Mod M3.exe');
  if (fs.existsSync(exe)) shell.openPath(exe);
});

ipcMain.on('setup:minimize', () => win && win.minimize());
ipcMain.on('setup:close', () => {
  if (win) win.close();
  else app.quit();
});

if (UPDATE_DIR) {
  app.whenReady().then(async () => {
    try {
      // Wait until the quitting app releases its executable (and profile)
      // instead of a fixed sleep, so the copy never races the old process.
      await waitForExeUnlocked(path.join(UPDATE_DIR, 'YT Mod M3.exe'), 20000);
      await doInstall(UPDATE_DIR, 'user', () => {});
      const exe = path.join(UPDATE_DIR, 'YT Mod M3.exe');
      if (fs.existsSync(exe)) shell.openPath(exe);
    } catch (err) {
      console.error('[updater-install]', err);
    } finally {
      app.quit();
    }
  });
} else {
  app.whenReady().then(createWindow);
}
app.on('window-all-closed', () => app.quit());
