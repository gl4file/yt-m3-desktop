'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseVersion, isNewerVersion, checkLatestRelease, cleanupOldUpdates } = require('../lib/updater.js');
const { getToneAdjustment, adjustTone, getPaletteTokens } = require('../lib/pure.js');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('parseVersion and isNewerVersion compare semver correctly', () => {
  assert.deepEqual(parseVersion('v1.0.8'), [1, 0, 8]);
  assert.deepEqual(parseVersion('1.0.7'), [1, 0, 7]);
  assert.equal(parseVersion('garbage'), null);
  assert.equal(isNewerVersion('1.0.8', '1.0.7'), true);
  assert.equal(isNewerVersion('1.0.7', '1.0.8'), false);
  assert.equal(isNewerVersion('1.0.7', '1.0.7'), false);
  assert.equal(isNewerVersion('2.0.0', '1.9.9'), true);
  assert.equal(isNewerVersion('nope', '1.0.7'), false);
});

test('checkLatestRelease parses GitHub release JSON and filters asset', async () => {
  const fakeFetch = async (url) => {
    assert.match(url, /releases\/latest$/);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: 'v1.0.8',
        assets: [
          { name: 'other.zip', browser_download_url: 'https://example/other.zip' },
          { name: 'YT-Mod-M3-Setup.exe', browser_download_url: 'https://example/setup.exe', size: 218000000 }
        ]
      })
    };
  };
  const res = await checkLatestRelease({ currentVersion: '1.0.7', fetchImpl: fakeFetch });
  assert.equal(res.available, true);
  assert.equal(res.version, '1.0.8');
  assert.equal(res.downloadUrl, 'https://example/setup.exe');

  const same = await checkLatestRelease({ currentVersion: '1.0.8', fetchImpl: fakeFetch });
  assert.equal(same.available, false);
});

test('cleanupOldUpdates removes previous setup files but keeps current', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yt-m3-upd-'));
  try {
    fs.writeFileSync(path.join(dir, 'yt-m3-update-1.exe'), 'x');
    fs.writeFileSync(path.join(dir, 'yt-m3-update-2.exe'), 'x');
    fs.writeFileSync(path.join(dir, 'unrelated.txt'), 'x');
    cleanupOldUpdates(dir, 'yt-m3-update-2.exe');
    assert.equal(fs.existsSync(path.join(dir, 'yt-m3-update-1.exe')), false);
    assert.equal(fs.existsSync(path.join(dir, 'yt-m3-update-2.exe')), true);
    assert.equal(fs.existsSync(path.join(dir, 'unrelated.txt')), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('saturation and brightness adjust palette tokens without breaking defaults', () => {
  assert.deepEqual(getToneAdjustment({}), { sat: 100, bri: 100 });
  assert.deepEqual(getToneAdjustment({ saturation: 999, brightness: 10 }), { sat: 140, bri: 60 });
  assert.equal(adjustTone('hsl(217, 30%, 15%)', 100, 100), 'hsl(217, 30%, 15%)');
  assert.equal(adjustTone('hsl(217, 30%, 15%)', 140, 120), 'hsl(217, 42%, 18%)');
  const base = getPaletteTokens({ accent: '#a8c7fa', theme: 'material-you', appearance: 'dark', amoled: false });
  const tuned = getPaletteTokens({
    accent: '#a8c7fa',
    theme: 'material-you',
    appearance: 'dark',
    amoled: false,
    saturation: 130,
    brightness: 115
  });
  assert.notEqual(base.cardTint, tuned.cardTint);
  assert.notEqual(base.validHex, tuned.validHex);
  assert.match(tuned.bgTint, /^hsl\(/);
});
