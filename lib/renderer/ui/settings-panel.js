'use strict';

// Settings-panel row factories for the mod Drawer.
// All factories are pure DOM builders (createElement/textContent only — no
// innerHTML, per YouTube Trusted Types). Accessibility: every interactive
// control carries role + aria-label; toggles expose aria-checked / aria-pressed
// through data-attributes that syncDrawerValues maintains.

const SVG_NS = 'http://www.w3.org/2000/svg';

function labelSpan(ctx, labelKey) {
  const span = document.createElement('span');
  span.dataset.i18n = labelKey;
  span.textContent = ctx.t(ctx.getLanguage(), labelKey);
  return span;
}

function makeSegmentedRow(ctx, labelKey, id, options) {
  const row = document.createElement('div');
  row.className = 'm3-row';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', ctx.t(ctx.getLanguage(), labelKey));
  const span = labelSpan(ctx, labelKey);
  const seg = document.createElement('div');
  seg.className = 'm3-seg';
  seg.id = id;
  seg.setAttribute('role', 'radiogroup');
  seg.setAttribute('aria-label', ctx.t(ctx.getLanguage(), labelKey));
  const buttons = new Map();
  for (const [val, text] of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.value = val;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', 'false');
    btn.setAttribute('aria-label', text);
    btn.textContent = text;
    seg.appendChild(btn);
    buttons.set(val, btn);
  }
  row.append(span, seg);
  return { row, seg, buttons };
}

function makePaletteRow(ctx, labelKey, id, palettes) {
  const row = document.createElement('div');
  row.className = 'm3-row m3-row-col';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', ctx.t(ctx.getLanguage(), labelKey));
  const span = labelSpan(ctx, labelKey);
  const wrap = document.createElement('div');
  wrap.className = 'm3-swatches';
  wrap.id = id;
  wrap.setAttribute('role', 'radiogroup');
  wrap.setAttribute('aria-label', ctx.t(ctx.getLanguage(), labelKey));
  const buttons = new Map();
  for (const p of palettes) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'm3-swatch';
    btn.dataset.hex = p.hex;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', 'false');
    btn.setAttribute('aria-label', p.label);
    const dot = document.createElement('span');
    dot.className = 'm3-swatch-dot';
    dot.style.background = p.hex;
    const name = document.createElement('span');
    name.textContent = p.label;
    btn.append(dot, name);
    wrap.appendChild(btn);
    buttons.set(p.hex.toLowerCase(), btn);
  }
  row.append(span, wrap);
  return { row, wrap, buttons };
}

function makeRangeRow(ctx, labelKey, id, min, max, value) {
  const row = document.createElement('div');
  row.className = 'm3-row m3-row-col';
  const head = document.createElement('div');
  head.className = 'm3-range-head';
  const span = labelSpan(ctx, labelKey);
  const valLabel = document.createElement('span');
  valLabel.className = 'm3-range-val';
  valLabel.id = `${id}-val`;
  valLabel.textContent = `${value}%`;
  head.append(span, valLabel);
  const input = document.createElement('input');
  input.type = 'range';
  input.className = 'm3-range';
  input.id = id;
  input.min = String(min);
  input.max = String(max);
  input.step = '1';
  input.value = String(value);
  input.setAttribute('aria-label', ctx.t(ctx.getLanguage(), labelKey));
  row.append(head, input);
  return { row, control: input, valLabel, labelEl: span };
}

function makeAvatarShapeRow(ctx, labelKey, id, shapes) {
  const row = document.createElement('div');
  row.className = 'm3-row m3-row-col';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', ctx.t(ctx.getLanguage(), labelKey));
  const span = labelSpan(ctx, labelKey);
  const grid = document.createElement('div');
  grid.className = 'm3-shape-grid';
  grid.id = id;
  grid.setAttribute('role', 'radiogroup');
  grid.setAttribute('aria-label', ctx.t(ctx.getLanguage(), labelKey));
  const buttons = new Map();
  for (const s of shapes) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'm3-shape-btn';
    btn.dataset.shape = s.id;
    btn.title = s.label;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', 'false');
    btn.setAttribute('aria-label', s.label);
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1 1');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', s.path);
    svg.appendChild(p);
    btn.appendChild(svg);
    grid.appendChild(btn);
    buttons.set(s.id, btn);
  }
  row.append(span, grid);
  return { row, grid, buttons };
}

function makeInputRow(ctx, labelKey, id, type) {
  const row = document.createElement('label');
  row.className = 'm3-row';
  const span = labelSpan(ctx, labelKey);
  const input = document.createElement('input');
  input.type = type;
  input.id = id;
  input.setAttribute('aria-label', ctx.t(ctx.getLanguage(), labelKey));
  if (type === 'checkbox') {
    input.setAttribute('role', 'switch');
    input.setAttribute('aria-checked', 'false');
  }
  row.append(span, input);
  return { row, control: input, labelEl: span };
}

function makeTextFieldRow(ctx, labelKey, id, value) {
  const row = document.createElement('div');
  row.className = 'm3-row m3-row-col';
  const span = labelSpan(ctx, labelKey);
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'm3-text';
  input.id = id;
  input.value = String(value || '');
  input.placeholder = '123456789012345678';
  input.setAttribute('aria-label', ctx.t(ctx.getLanguage(), labelKey));
  row.append(span, input);
  return { row, control: input };
}

module.exports = {
  SVG_NS,
  makeSegmentedRow,
  makePaletteRow,
  makeRangeRow,
  makeAvatarShapeRow,
  makeInputRow,
  makeTextFieldRow
};
