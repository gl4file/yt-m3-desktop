const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const {
  AD_HOSTS,
  MAX_RESPONSE_BYTES,
  hasJsonContentType,
  isPlayerResponseUrl,
  parsePlayerResponse,
  processPlayerResponse,
  shouldBlockRequest,
  stripAdPlacements
} = require('./lib/adblock.js');
const { createDiscordRpc } = require('./lib/discord-rpc.js');

// Opt-in CDP for direct inspection of the live YouTube page:
//   $env:YT_M3_REMOTE_DEBUG='9223'; npm start   (or: electron . --remote-debugging-port=9223)
// Then attach Chrome DevTools / CDP to http://127.0.0.1:9223/json/list
const remoteDebugArg = process.argv.find((a) => a.startsWith('--remote-debugging-port='));
const remoteDebugPort = Number(process.env.YT_M3_REMOTE_DEBUG || (remoteDebugArg ? remoteDebugArg.split('=')[1] : ''));
if (Number.isInteger(remoteDebugPort) && remoteDebugPort > 0) {
  app.commandLine.appendSwitch('remote-debugging-port', String(remoteDebugPort));
}

const cfgPath = path.join(app.getPath('userData'), 'yt-mod-m3.json');
const projectPluginsDir = path.join(__dirname, 'plugins');
const userPluginsDir = path.join(app.getPath('userData'), 'plugins');

const defaults = {
  theme: 'material-you',
  appearance: 'dark',
  amoled: true,
  reduceMotion: false,
  hideAds: true,
  accent: '#a8c7fa',
  avatarShape: 'circle',
  cornerRadiusPct: 70,
  discordRpc: false,
  discordClientId: '',
  language: 'ru',
  fontStyle: 'sans',
  pluginsEnabled: {}
};

const AI_GUIDE_TEXT = `# YT Mod M3 — AI Plugin Guide

Ты пишешь локальный плагин для Electron-клиента **YT Mod M3** (YouTube с Material Design 3 / Material You).

> **Внимание:** \`node:vm\` — не граница безопасности. Плагины выполняются в процессе мода и имеют доступ к странице YouTube. Включайте только плагины, исходник которых вы проверили.

## Обязательные правила совместимости
1. **Формат файлов**:
   - JS-плагин: \`plugins/<name>.js\` (CommonJS), в первой строке можно указать \`// @m3-api-version 1\`.
   - CSS-плагин: \`plugins/<name>.css\`.
2. **Никакого \`innerHTML\` / \`outerHTML\` / \`document.write\`**: на YouTube включён строгий Trusted Types. Создавай DOM через \`document.createElement\` / \`createElementNS\` и текст через \`textContent\`.
3. **Экспорт JS-плагина**:
   \`\`\`js
   module.exports = function register(api) {
     return () => {};
   };
   \`\`\`
4. **Доступное API (\`api\`) — версия 1**:
   - \`api.version\` — текущая версия API (1).
   - \`api.requireVersion(1)\` — проверка совместимости, бросает ошибку при несовпадении.
   - \`api.addStyle(cssText)\` — добавляет \`<style>\` и возвращает функцию удаления.
   - \`api.getConfig()\` — возвращает копию текущего конфига мода.
`;

function loadCfg() {
  try {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    return {
      ...defaults,
      ...parsed,
      pluginsEnabled: { ...defaults.pluginsEnabled, ...(parsed.pluginsEnabled || {}) }
    };
  } catch {
    return { ...defaults, pluginsEnabled: {} };
  }
}

function saveCfg(cfg) {
  fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
}

function ensurePluginDirs() {
  fs.mkdirSync(projectPluginsDir, { recursive: true });
  fs.mkdirSync(userPluginsDir, { recursive: true });

  const guidePath = path.join(projectPluginsDir, 'AI_PLUGIN_GUIDE.md');
  if (!fs.existsSync(guidePath)) {
    fs.writeFileSync(guidePath, AI_GUIDE_TEXT, 'utf8');
  }

  const sampleJs = path.join(projectPluginsDir, 'hello-m3.example.js');
  if (!fs.existsSync(sampleJs)) {
    fs.writeFileSync(
      sampleJs,
      [
        'module.exports = function register(api) {',
        '  const removeStyle = api.addStyle(".yt-m3-plugin-badge{position:fixed;bottom:16px;right:16px;z-index:99990;padding:6px 12px;border-radius:999px;background:var(--m3-accent,#a8c7fa);color:#111;font:600 12px system-ui,sans-serif;pointer-events:none;opacity:.92}");',
        '  const badge = document.createElement("div");',
        '  badge.className = "yt-m3-plugin-badge";',
        '  badge.textContent = "Plugin: hello-m3";',
        '  document.body.appendChild(badge);',
        '  return () => { badge.remove(); removeStyle(); };',
        '};'
      ].join('\n'),
      'utf8'
    );
  }
}

function scanPluginsFromDir(dir, source) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (ext !== '.js' && ext !== '.css') continue;
    const fullPath = path.join(dir, entry.name);
    const id = `${source}:${entry.name}`;
    try {
      const content = fs.readFileSync(fullPath, 'utf8');
      result.push({
        id,
        name: entry.name,
        type: ext === '.css' ? 'css' : 'js',
        source,
        path: fullPath,
        content,
        error: null
      });
    } catch (err) {
      result.push({
        id,
        name: entry.name,
        type: ext === '.css' ? 'css' : 'js',
        source,
        path: fullPath,
        content: '',
        error: String(err?.message || err)
      });
    }
  }
  return result;
}

function listPlugins() {
  ensurePluginDirs();
  const all = [
    ...scanPluginsFromDir(projectPluginsDir, 'project'),
    ...scanPluginsFromDir(userPluginsDir, 'user')
  ];
  return all.map((p) => ({
    ...p,
    enabled: Boolean(cfg.pluginsEnabled?.[p.id])
  }));
}

let mainWin;
let cfg = loadCfg();

function syncCfg() {
  saveCfg(cfg);
  mainWin?.webContents.send('mod:cfg', cfg);
}

function syncPlugins() {
  mainWin?.webContents.send('mod:plugins', listPlugins());
}

app.whenReady().then(() => {
  ensurePluginDirs();
  syncDiscordRpc();
  const preloadPath = path.join(__dirname, 'preload.js');

  // Network adblock (active only when hideAds is on): cancel requests to the
  // ad-serving hosts so companion/display/teaser creatives never load. The
  // in-stream video ad itself is handled in the renderer (cleanVideoAds).
  try {
    session.defaultSession.webRequest.onBeforeRequest(
      { urls: AD_HOSTS.map((h) => `*://${h}/*`).concat(AD_HOSTS.map((h) => `*://*.${h}/*`)) },
      (details, callback) => {
        callback({ cancel: shouldBlockRequest(details.url, cfg.hideAds) });
      }
    );
  } catch (err) {
    console.error('ADBLOCK SETUP ERROR:', err);
  }

  mainWin = new BrowserWindow({
    width: 1280,
    height: 800,
    autoHideMenuBar: true,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      devTools: true
    }
  });

  mainWin.removeMenu();

  // In-stream ad blocker: intercept Innertube player responses and strip the
  // ad placements/breaks so no pre-roll/mid-roll break is ever scheduled.
  // Only the player endpoint is touched; streaming data passes through
  // unchanged when there is nothing to strip. The renderer watcher
  // (cleanVideoAds) remains as a fallback if an ad ever slips through.
  let adDebuggerWanted = true;
  const attachAdBlocker = () => {
    if (!adDebuggerWanted || !mainWin || mainWin.isDestroyed()) return;
    const dbg = mainWin.webContents.debugger;
    if (dbg.isAttached()) return;
    try {
      dbg.attach('1.3');
    } catch {
      return;
    }
    dbg.on('message', async (_event, method, params) => {
      if (method !== 'Fetch.requestPaused' || !params) return;
      const { requestId, responseStatusCode, request, responseHeaders } = params;
      const continueRequest = () => dbg.sendCommand('Fetch.continueRequest', { requestId }).catch(() => {});
      if (!cfg.hideAds) {
        await continueRequest();
        return;
      }
      // Only the exact Innertube player endpoint is ever inspected. Anything
      // else (including lookalike hosts/paths) passes through untouched.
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
        const bodyBase64 = resp.base64Encoded
          ? resp.body
          : Buffer.from(resp.body || '', 'utf8').toString('base64');
        const decision = processPlayerResponse({
          url: request.url,
          headers: responseHeaders,
          bodyBase64,
          hideAds: cfg.hideAds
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
      } catch {
        await continueRequest();
      }
    });
    dbg.sendCommand('Fetch.enable', {
      patterns: [{ urlPattern: 'https://www.youtube.com/youtubei/v1/player*', requestStage: 'Response' }]
    }).catch(() => {});
  };
  attachAdBlocker();
  // DevTools (F12) detach steals the debugger; re-attach when it closes.
  mainWin.webContents.on('devtools-closed', () => {
    setTimeout(attachAdBlocker, 300);
  });

  mainWin.loadURL('https://www.youtube.com');

  mainWin.webContents.once('dom-ready', () => {
    mainWin.webContents.send('mod:cfg', cfg);
    syncPlugins();
  });

  mainWin.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;

    if (input.key === 'F11') {
      event.preventDefault();
      mainWin.setFullScreen(!mainWin.isFullScreen());
      return;
    }

    const isDevTools =
      input.key === 'F12' ||
      (input.control && input.shift && input.key.toLowerCase() === 'i');
    if (isDevTools) {
      event.preventDefault();
      if (mainWin.webContents.isDevToolsOpened()) {
        mainWin.webContents.closeDevTools();
      } else {
        mainWin.webContents.openDevTools({ mode: 'detach' });
      }
    }
  });

  mainWin.webContents.on('preload-error', (_, errPath, error) => {
    console.error('PRELOAD ERROR:', errPath, error);
  });
});

// Discord Rich Presence (local IPC, no external dependency).
// Only generic page context is sent — no video titles, channel names or URLs.
let discordRpc = null;
let discordRpcClientId = '';
let discordActivity = {
  details: 'YT Mod M3',
  state: 'Material You',
  timestamps: { start: Math.floor(Date.now() / 1000) }
};

function syncDiscordRpc() {
  const id = String(cfg.discordClientId || '').trim();
  if (!cfg.discordRpc || !/^\d{10,25}$/.test(id)) {
    if (discordRpc) {
      discordRpc.close();
      discordRpc = null;
      discordRpcClientId = '';
    }
    return;
  }
  if (!discordRpc || discordRpcClientId !== id) {
    if (discordRpc) discordRpc.close();
    discordRpcClientId = id;
    discordRpc = createDiscordRpc({ clientId: id });
  }
  discordRpc.setActivity(discordActivity);
}

ipcMain.on('mod:discordActivity', (_, patch = {}) => {
  const context = String(patch.state || '').slice(0, 80);
  discordActivity = {
    ...discordActivity,
    state: context || 'Material You'
  };
  syncDiscordRpc();
});

app.on('will-quit', () => {
  if (discordRpc) discordRpc.close();
});

ipcMain.handle('mod:getCfg', () => cfg);
ipcMain.on('mod:setCfg', (_, patch) => {
  cfg = {
    ...cfg,
    ...patch,
    pluginsEnabled: {
      ...cfg.pluginsEnabled,
      ...(patch?.pluginsEnabled || {})
    }
  };
  syncCfg();
  syncDiscordRpc();
});

ipcMain.handle('mod:getPlugins', () => listPlugins());
ipcMain.handle('mod:setPluginEnabled', (_, { id, enabled }) => {
  cfg.pluginsEnabled = { ...cfg.pluginsEnabled, [id]: Boolean(enabled) };
  saveCfg(cfg);
  const plugins = listPlugins();
  mainWin?.webContents.send('mod:plugins', plugins);
  return plugins;
});
ipcMain.handle('mod:openPluginsDir', async (_, target = 'project') => {
  const dir = target === 'user' ? userPluginsDir : projectPluginsDir;
  ensurePluginDirs();
  await shell.openPath(dir);
  return dir;
});