'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  LANGUAGES,
  FONT_STYLES,
  STRINGS,
  getValidLanguageId,
  getValidFontStyleId,
  getFontStack,
  t
} = require('../lib/i18n.js');
const {
  OP,
  encodeFrame,
  decodeFrame,
  ipcPaths,
  createDiscordRpc
} = require('../lib/discord-rpc.js');

test('i18n: every language covers the full key set with non-empty strings', () => {
  const baseKeys = Object.keys(STRINGS.ru).sort();
  assert.ok(LANGUAGES.length >= 12);
  for (const lang of LANGUAGES) {
    const dict = STRINGS[lang.id];
    assert.ok(dict, `missing dictionary: ${lang.id}`);
    assert.deepEqual(Object.keys(dict).sort(), baseKeys, `key mismatch in ${lang.id}`);
    for (const key of baseKeys) {
      assert.equal(typeof dict[key], 'string', `${lang.id}.${key}`);
      assert.ok(dict[key].trim().length > 0, `${lang.id}.${key} is empty`);
    }
    assert.ok(lang.label.trim().length > 0);
  }
  assert.ok(LANGUAGES.some((l) => l.id === 'en'));
  assert.ok(LANGUAGES.some((l) => l.id === 'zh'));
});

test('i18n: unknown language and keys fall back safely', () => {
  assert.equal(getValidLanguageId('xx'), 'ru');
  assert.equal(getValidLanguageId('en'), 'en');
  assert.equal(t('en', 'theme'), 'Theme');
  assert.equal(t('xx', 'theme'), STRINGS.ru.theme);
  assert.equal(t('en', 'missing-key'), 'missing-key');
});

test('i18n: font styles resolve to valid CSS stacks', () => {
  assert.ok(FONT_STYLES.length >= 2);
  assert.equal(getValidFontStyleId('nope'), 'sans');
  assert.equal(getValidFontStyleId('serif'), 'serif');
  for (const f of FONT_STYLES) {
    assert.ok(f.label.trim().length > 0);
    assert.equal(getFontStack(f.id), f.stack);
    assert.ok(!/[;{}]/.test(f.stack), 'font stack must not inject CSS');
  }
});

test('discord rpc: frame round-trip and header validation', () => {
  const frameBuf = encodeFrame(OP.FRAME, { cmd: 'SET_ACTIVITY', nonce: '1' });
  assert.equal(frameBuf.readUInt32LE(0), OP.FRAME);
  const decoded = decodeFrame(frameBuf.subarray(0, 8), frameBuf.subarray(8));
  assert.equal(decoded.opcode, OP.FRAME);
  assert.equal(decoded.length, frameBuf.length - 8);
  assert.deepEqual(decoded.data, { cmd: 'SET_ACTIVITY', nonce: '1' });

  assert.equal(decodeFrame(null, null), null);
  assert.equal(decodeFrame(Buffer.alloc(4), Buffer.alloc(0)), null);
  const bad = Buffer.alloc(8);
  bad.writeUInt32LE(OP.FRAME, 0);
  bad.writeUInt32LE(9 * 1024 * 1024, 4);
  assert.equal(decodeFrame(bad, Buffer.alloc(0)), null);
});

test('discord rpc: ipc paths include numbered pipes', () => {
  const paths = ipcPaths();
  assert.ok(paths.length > 0);
  assert.ok(paths.some((p) => p.includes('discord-ipc-0')));
});

test('discord rpc: disabled/invalid client id stays idle and close is safe', () => {
  const rpc = createDiscordRpc({ clientId: '' });
  assert.equal(rpc.getStatus(), 'idle');
  rpc.setActivity({ details: 'x', state: 'y' });
  rpc.close();
  assert.equal(rpc.getStatus(), 'closed');
  rpc.close();
});

test('discord rpc: handshake, READY and SET_ACTIVITY over a local pipe', async () => {
  const net = require('node:net');
  const os = require('node:os');
  const path = require('node:path');
  const fs = require('node:fs');
  const pipePath = process.platform === 'win32'
    ? `\\\\.\\pipe\\yt-m3-rpc-test-${process.pid}`
    : path.join(os.tmpdir(), `yt-m3-rpc-test-${process.pid}.sock`);
  if (process.platform !== 'win32') { try { fs.unlinkSync(pipePath); } catch {} }

  const seen = [];
  const server = net.createServer((sock) => {
    let buf = Buffer.alloc(0);
    sock.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (buf.length >= 8) {
        const len = buf.readUInt32LE(4);
        if (buf.length < 8 + len) return;
        const frame = decodeFrame(buf.subarray(0, 8), buf.subarray(8));
        buf = buf.subarray(8 + len);
        seen.push(frame);
        if (frame.opcode === OP.HANDSHAKE) {
          sock.write(encodeFrame(OP.FRAME, { cmd: 'DISPATCH', evt: 'READY', data: { v: 1 } }));
        }
      }
    });
  });
  await new Promise((resolve) => server.listen(pipePath, resolve));

  const rpc = createDiscordRpc({ clientId: '123456789012345678', paths: [pipePath], logger: { warn() {} } });
  rpc.setActivity({ details: 'YT Mod M3', state: 'Watching' });

  const deadline = Date.now() + 4000;
  while (Date.now() < deadline && !seen.some((f) => f.data?.cmd === 'SET_ACTIVITY')) {
    await new Promise((r) => setTimeout(r, 25));
  }
  rpc.close();
  await new Promise((resolve) => server.close(resolve));
  if (process.platform !== 'win32') { try { fs.unlinkSync(pipePath); } catch {} }

  assert.equal(seen.length >= 2, true, 'expected handshake and activity frames');
  assert.equal(seen[0].opcode, OP.HANDSHAKE);
  assert.equal(seen[0].data.client_id, '123456789012345678');
  const activity = seen.find((f) => f.data?.cmd === 'SET_ACTIVITY');
  assert.ok(activity, 'SET_ACTIVITY not received');
  assert.equal(activity.data.args.activity.state, 'Watching');
  assert.equal(activity.data.args.pid, process.pid);
});
