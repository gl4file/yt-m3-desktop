'use strict';

// Minimal Discord local IPC client (no third-party dependency).
// Protocol: [opcode uint32 LE][length uint32 LE][JSON payload]
// Opcodes: 0 HANDSHAKE, 1 FRAME, 2 CLOSE, 4 PING.

const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const OP = Object.freeze({
  HANDSHAKE: 0,
  FRAME: 1,
  CLOSE: 2,
  PING: 4
});

function encodeFrame(opcode, payload) {
  const body = Buffer.from(typeof payload === 'string' ? payload : JSON.stringify(payload || {}), 'utf8');
  const header = Buffer.alloc(8);
  header.writeUInt32LE(opcode & 0xffffffff, 0);
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

function decodeFrame(header, body) {
  if (!header || header.length < 8) return null;
  const opcode = header.readUInt32LE(0);
  const length = header.readUInt32LE(4);
  if (!Number.isFinite(length) || length < 0 || length > 4 * 1024 * 1024) return null;
  const buf = Buffer.isBuffer(body) ? body : Buffer.alloc(0);
  if (buf.length < length) return null;
  const text = buf.subarray(0, length).toString('utf8');
  let data = null;
  try { data = JSON.parse(text); } catch { data = text; }
  return { opcode, length, data };
}

function ipcPaths() {
  const out = [];
  if (process.platform === 'win32') {
    for (let i = 0; i < 10; i++) out.push(`\\\\?\\pipe\\discord-ipc-${i}`);
  } else {
    const dirs = [
      process.env.XDG_RUNTIME_DIR,
      process.env.TMPDIR,
      '/tmp',
      os.tmpdir()
    ].filter(Boolean);
    for (const dir of dirs) {
      for (let i = 0; i < 10; i++) out.push(path.join(dir, `discord-ipc-${i}`));
    }
  }
  return [...new Set(out)];
}

// Returns a small controller: { setActivity(activity), close(), getStatus() }
function createDiscordRpc({ clientId, pid = process.pid, logger = console, paths = null } = {}) {
  let socket = null;
  let ready = false;
  let closed = false;
  let retryTimer = null;
  let pendingActivity = null;
  let nonce = 0;
  let status = 'idle';

  const send = (opcode, payload) => {
    if (!socket || socket.destroyed) return false;
    try {
      socket.write(encodeFrame(opcode, payload));
      return true;
    } catch {
      return false;
    }
  };

  const flushActivity = () => {
    if (!ready || !pendingActivity) return;
    const cmd = {
      cmd: 'SET_ACTIVITY',
      args: { pid, activity: pendingActivity },
      nonce: String(++nonce)
    };
    send(OP.FRAME, cmd);
  };

  const scheduleReconnect = () => {
    if (closed || retryTimer) return;
    status = 'retrying';
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, 5000);
    if (retryTimer.unref) retryTimer.unref();
  };

  const connect = () => {
    if (closed || !clientId) return;
    const candidates = Array.isArray(paths) && paths.length ? paths : ipcPaths();
    let idx = 0;
    status = 'connecting';

    const tryNext = () => {
      if (closed) return;
      if (idx >= candidates.length) {
        scheduleReconnect();
        return;
      }
      const target = candidates[idx++];
      const sock = net.connect(target);
      socket = sock;
      let headerBuf = Buffer.alloc(0);
      let bodyBuf = Buffer.alloc(0);

      sock.on('connect', () => {
        send(OP.HANDSHAKE, { v: 1, client_id: String(clientId) });
      });

      sock.on('data', (chunk) => {
        bodyBuf = Buffer.concat([bodyBuf, chunk]);
        while (bodyBuf.length >= 8) {
          const frame = decodeFrame(bodyBuf.subarray(0, 8), bodyBuf.subarray(8));
          if (!frame) { sock.destroy(); return; }
          const total = 8 + frame.length;
          if (bodyBuf.length < total) return;
          bodyBuf = bodyBuf.subarray(total);
          if (frame.opcode === OP.PING) {
            send(OP.PING, frame.data);
          } else if (frame.opcode === OP.FRAME && frame.data) {
            if (frame.data.evt === 'READY') {
              ready = true;
              status = 'connected';
              flushActivity();
            } else if (frame.data.evt === 'ERROR') {
              status = 'error';
              logger.warn?.('[discord-rpc]', frame.data.data?.message || 'ERROR');
            }
          } else if (frame.opcode === OP.CLOSE) {
            sock.destroy();
          }
        }
      });

      sock.on('error', () => {
        if (socket === sock) socket = null;
        sock.destroy();
        tryNext();
      });

      sock.on('close', () => {
        if (socket === sock) {
          socket = null;
          ready = false;
          if (!closed) scheduleReconnect();
        }
      });
    };
    tryNext();
  };

  connect();

  return {
    setActivity(activity) {
      pendingActivity = activity || null;
      flushActivity();
    },
    close() {
      closed = true;
      ready = false;
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = null;
      if (socket && !socket.destroyed) {
        send(OP.CLOSE, {});
        socket.destroy();
      }
      socket = null;
      status = 'closed';
    },
    getStatus() {
      return status;
    }
  };
}

module.exports = {
  OP,
  encodeFrame,
  decodeFrame,
  ipcPaths,
  createDiscordRpc
};
