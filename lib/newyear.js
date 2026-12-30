'use strict';

// New Year overlay for YT Mod M3: a physical snow layer plus a hanging
// garland, drawn on canvases that sit above the page but take no input.
// Snow uses simple physics (gravity, wind sway, terminal velocity, size/
// opacity variance, density by depth layer). The garland is a catenary-ish
// sagging wire with blinking M3-toned bulbs. Everything stops when the
// user enables reduceMotion, and only ONE snow+garland pair exists at a
// time (idempotent ensure); cleanup always removes listeners and the RAF.

const SNOW_CANVAS_ID = 'yt-mod-m3-newyear-snow';
const GARLAND_CANVAS_ID = 'yt-mod-m3-newyear-garland';
const OVERLAY_Z = 100020;

function isNewYearDate(date = new Date()) {
  return date.getMonth() === 11 && date.getDate() >= 20;
}

function createSnowField({ width, height, count = 140, random = Math.random } = {}) {
  const flakes = [];
  for (let i = 0; i < count; i++) {
    const depth = random();
    flakes.push({
      x: random() * width,
      y: random() * height,
      depth,
      radius: 0.8 + depth * 2.4,
      speed: 0.35 + depth * 1.1,
      swayPhase: random() * Math.PI * 2,
      swayAmp: 12 + depth * 28,
      opacity: 0.35 + depth * 0.55
    });
  }
  return flakes;
}

function stepSnow(flakes, { width, height, time, wind = 0 } = {}) {
  for (const f of flakes) {
    f.y += f.speed;
    f.x += Math.sin(time * 0.001 + f.swayPhase) * 0.35 + (wind || 0);
    if (f.y > height + f.radius) {
      f.y = -f.radius;
    }
    if (f.x > width + 4) f.x = -4;
    if (f.x < -4) f.x = width + 4;
  }
  return flakes;
}

function garlandBulbs({ width, sag = 54, count = 26 } = {}) {
  const bulbs = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = t * width;
    // Quadratic bezier from (0,14) control (w/2, 14+2*sag) to (w,14)
    const y = 14 + 2 * sag * t * (1 - t);
    bulbs.push({ x, y, phase: (i % 4) * (Math.PI / 2), hueShift: i % 4 });
  }
  return bulbs;
}

function createSnowDrifts({ width, segments = 24 } = {}) {
  const drifts = [];
  for (let i = 0; i < segments; i++) {
    drifts.push({ x0: (width / segments) * i, x1: (width / segments) * (i + 1), height: 4, target: 4 });
  }
  return drifts;
}

function stepSnowDrifts(drifts, { melt = 0.008 } = {}) {
  for (const d of drifts) {
    if (d.height < d.target) d.height = Math.min(d.target, d.height + 0.35);
    else if (d.height > d.target) d.height = Math.max(d.target, d.height - melt);
    if (d.height < 2) d.height = 2;
  }
  return drifts;
}

function depositSnow(drifts, x, amount = 0.8) {
  if (!drifts.length) return drifts;
  const segWidth = drifts[0].x1 - drifts[0].x0;
  const idx = Math.max(0, Math.min(drifts.length - 1, Math.floor(x / segWidth)));
  drifts[idx].target = Math.min(26, drifts[idx].target + amount);
  return drifts;
}

function drawDrifts(ctx, drifts, height) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  for (let i = 0; i < drifts.length; i++) {
    const d = drifts[i];
    const y = height - d.height;
    if (i === 0) ctx.moveTo(d.x0, y);
    else ctx.lineTo(d.x0, y);
    ctx.quadraticCurveTo((d.x0 + d.x1) / 2, y - 6, d.x1, height - drifts[i].height);
  }
  ctx.lineTo(drifts[drifts.length - 1].x1, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
}

function createNewYearOverlay({ getConfig, accentColor } = {}) {
  let snowCanvas = null;
  let garlandCanvas = null;
  let rafId = 0;
  let running = false;
  let flakes = [];
  let drifts = [];
  let bulbs = [];
  let resizeHandler = null;
  let lastIntensity = -1;

  const enabled = () => {
    const cfg = typeof getConfig === 'function' ? getConfig() : {};
    if (!cfg || cfg.newYear === false) return false;
    if (cfg.reduceMotion) return false;
    return true;
  };

  const sizeCanvases = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const canvas of [snowCanvas, garlandCanvas]) {
      if (!canvas) continue;
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };

  const ensureCanvases = () => {
    if (!document.documentElement) return false;
    if (!snowCanvas || !document.contains(snowCanvas)) {
      snowCanvas = document.createElement('canvas');
      snowCanvas.id = SNOW_CANVAS_ID;
      snowCanvas.setAttribute('aria-hidden', 'true');
    }
    if (!garlandCanvas || !document.contains(garlandCanvas)) {
      garlandCanvas = document.createElement('canvas');
      garlandCanvas.id = GARLAND_CANVAS_ID;
      garlandCanvas.setAttribute('aria-hidden', 'true');
    }
    for (const canvas of [garlandCanvas, snowCanvas]) {
      canvas.style.position = 'fixed';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.pointerEvents = 'none';
    }
    garlandCanvas.style.zIndex = String(OVERLAY_Z - 1);
    snowCanvas.style.zIndex = String(OVERLAY_Z);
    if (!document.contains(garlandCanvas)) document.body.appendChild(garlandCanvas);
    if (!document.contains(snowCanvas)) document.body.appendChild(snowCanvas);
    return true;
  };

  const drawSnow = (time) => {
    const ctx = snowCanvas.getContext('2d');
    if (!ctx) return;
    const cfg = typeof getConfig === 'function' ? getConfig() : {};
    const intensity = Math.max(0, Math.min(100, Number(cfg.snowIntensity) || 0));
    const targetCount = Math.round((intensity / 100) * 220);
    if (intensity !== lastIntensity) {
      lastIntensity = intensity;
      while (flakes.length > targetCount) flakes.pop();
      while (flakes.length < targetCount) {
        const depth = Math.random();
        flakes.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * -window.innerHeight,
          depth,
          radius: 0.8 + depth * 2.4,
          speed: 0.35 + depth * 1.1,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 12 + depth * 28,
          opacity: 0.35 + depth * 0.55
        });
      }
    }
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    stepSnow(flakes, { width: window.innerWidth, height: window.innerHeight, time });
    for (const f of flakes) {
      if (f.y >= window.innerHeight - 4 && f.y < window.innerHeight + 4) depositSnow(drifts, f.x, 0.4);
    }
    stepSnowDrifts(drifts);
    ctx.fillStyle = '#ffffff';
    for (const f of flakes) {
      ctx.globalAlpha = f.opacity;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawDrifts(ctx, drifts, window.innerHeight);
  };

  const drawGarland = (time) => {
    const ctx = garlandCanvas.getContext('2d');
    if (!ctx) return;
    const w = window.innerWidth;
    ctx.clearRect(0, 0, w, 140);
    ctx.strokeStyle = 'rgba(120,140,120,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(w / 2, 14 + 108, w, 14);
    ctx.stroke();
    const accent = typeof accentColor === 'function' ? accentColor() : '#a8c7fa';
    for (let i = 0; i < bulbs.length; i++) {
      const bulb = bulbs[i];
      const tw = 0.55 + 0.45 * Math.sin(time * 0.004 + bulb.phase);
      const stem = 8 - (i % 2);
      ctx.strokeStyle = 'rgba(90,110,90,0.9)';
      ctx.beginPath();
      ctx.moveTo(bulb.x, bulb.y);
      ctx.lineTo(bulb.x, bulb.y + stem);
      ctx.stroke();
      ctx.beginPath();
      ctx.fillStyle =
        bulb.hueShift === 0 ? accent : bulb.hueShift === 1 ? '#f2b8b5' : bulb.hueShift === 2 ? '#f6be4f' : '#6dd58c';
      ctx.globalAlpha = 0.45 + tw * 0.55;
      ctx.arc(bulb.x, bulb.y + stem + 5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    void ctx;
  };

  const frame = (time) => {
    if (!running) return;
    if (!snowCanvas || !garlandCanvas || !document.contains(snowCanvas)) {
      stop();
      return;
    }
    drawSnow(time || 0);
    drawGarland(time || 0);
    rafId = requestAnimationFrame(frame);
  };

  function ensure() {
    if (!enabled()) {
      stop();
      return false;
    }
    if (!ensureCanvases()) return false;
    if (running) return true;
    sizeCanvases();
    if (!flakes.length) flakes = createSnowField({ width: window.innerWidth, height: window.innerHeight });
    if (!drifts.length) drifts = createSnowDrifts({ width: window.innerWidth });
    bulbs = garlandBulbs({ width: window.innerWidth });
    resizeHandler = () => {
      sizeCanvases();
      bulbs = garlandBulbs({ width: window.innerWidth });
      drifts = createSnowDrifts({ width: window.innerWidth });
    };
    window.addEventListener('resize', resizeHandler);
    running = true;
    rafId = requestAnimationFrame(frame);
    return true;
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    if (resizeHandler) {
      window.removeEventListener('resize', resizeHandler);
      resizeHandler = null;
    }
    if (snowCanvas) snowCanvas.remove();
    if (garlandCanvas) garlandCanvas.remove();
    snowCanvas = null;
    garlandCanvas = null;
    flakes = [];
    drifts = [];
    bulbs = [];
    lastIntensity = -1;
  }

  function sync() {
    return enabled() ? ensure() : (stop(), false);
  }

  return {
    ensure,
    stop,
    sync,
    isRunning: () => running,
    _internals: {
      createSnowField,
      stepSnow,
      garlandBulbs,
      isNewYearDate,
      createSnowDrifts,
      stepSnowDrifts,
      depositSnow
    }
  };
}

module.exports = {
  SNOW_CANVAS_ID,
  GARLAND_CANVAS_ID,
  isNewYearDate,
  createSnowField,
  stepSnow,
  garlandBulbs,
  createSnowDrifts,
  stepSnowDrifts,
  depositSnow,
  createNewYearOverlay
};
