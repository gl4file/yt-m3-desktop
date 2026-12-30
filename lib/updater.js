'use strict';

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');
const { URL } = require('node:url');

const REPO = 'gl4file/yt-m3-desktop';
const ASSET_NAME = 'YT-Mod-M3-Setup.exe';
const CHECK_TIMEOUT_MS = 6000;

function parseVersion(tag) {
  const m = String(tag || '').match(/v?(\d+)\.(\d+)\.(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function isNewerVersion(latest, current) {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

function requestJson(url, timeoutMs = CHECK_TIMEOUT_MS, fetchImpl = globalThis.fetch) {
  return fetchImpl(url, {
    headers: { 'User-Agent': 'yt-m3-desktop-updater', Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(timeoutMs)
  }).then(async (res) => {
    if (!res.ok) throw new Error(`GitHub API HTTP ${res.status}`);
    return res.json();
  });
}

async function checkLatestRelease({ currentVersion, repo = REPO, fetchImpl = globalThis.fetch } = {}) {
  const data = await requestJson(`https://api.github.com/repos/${repo}/releases/latest`, CHECK_TIMEOUT_MS, fetchImpl);
  const version = String(data.tag_name || '').replace(/^v/, '');
  const asset = (Array.isArray(data.assets) ? data.assets : []).find((a) => a.name === ASSET_NAME);
  return {
    available: Boolean(isNewerVersion(version, currentVersion) && asset?.browser_download_url),
    version,
    downloadUrl: asset?.browser_download_url || null,
    size: asset?.size || 0
  };
}

function downloadFile(url, destPath, { onProgress, timeoutMs = 180000, maxRedirects = 5 } = {}) {
  return new Promise((resolve, reject) => {
    let redirects = 0;
    const cleanup = (err) => {
      try {
        fs.unlinkSync(destPath);
      } catch {}
      reject(err);
    };
    const get = (target) => {
      const req = https.get(
        target,
        {
          headers: { 'User-Agent': 'yt-m3-desktop-updater' },
          timeout: timeoutMs
        },
        (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            res.resume();
            if (++redirects > maxRedirects) return cleanup(new Error('Too many redirects'));
            return get(new URL(res.headers.location, target).toString());
          }
          if (res.statusCode !== 200) {
            res.resume();
            return cleanup(new Error(`Download HTTP ${res.statusCode}`));
          }
          const total = Number(res.headers['content-length']) || 0;
          if (total && total < 10 * 1024 * 1024) {
            res.resume();
            return cleanup(new Error('Downloaded file is unexpectedly small'));
          }
          fs.mkdirSync(path.dirname(destPath), { recursive: true });
          const out = fs.createWriteStream(destPath);
          let received = 0;
          res.on('data', (chunk) => {
            received += chunk.length;
            if (onProgress) onProgress(total ? Math.min(100, Math.round((received / total) * 100)) : 0);
          });
          res.on('error', (err) => {
            out.destroy();
            cleanup(err);
          });
          out.on('error', cleanup);
          out.on('finish', () => resolve(destPath));
          res.pipe(out);
        }
      );
      req.on('timeout', () => {
        req.destroy();
        cleanup(new Error('Download timed out'));
      });
      req.on('error', cleanup);
    };
    get(url);
  });
}

function cleanupOldUpdates(tempDir, keep = '') {
  try {
    for (const name of fs.readdirSync(tempDir)) {
      if (!/^yt-m3-update-.*\.exe$/i.test(name) || name === keep) continue;
      try {
        fs.unlinkSync(path.join(tempDir, name));
      } catch {}
    }
  } catch {}
}

module.exports = {
  REPO,
  ASSET_NAME,
  parseVersion,
  isNewerVersion,
  checkLatestRelease,
  downloadFile,
  cleanupOldUpdates
};
