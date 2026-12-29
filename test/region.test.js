'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  REGIONS,
  getValidRegionId,
  getRegion,
  regionLanguage,
  withRegionParams,
  withRegionBody,
  applyRegionPref
} = require('../lib/region.js');

test('region catalog is unique and includes AUTO', () => {
  assert.ok(REGIONS.length >= 15);
  assert.equal(REGIONS[0].id, '');
  const ids = REGIONS.map((r) => r.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length);
  for (const r of REGIONS) {
    assert.ok(r.code && r.label);
    if (r.id) assert.ok(/^[A-Z]{2}$/.test(r.id));
  }
});

test('getValidRegionId falls back to AUTO and getRegion returns entry', () => {
  assert.equal(getValidRegionId('de'), 'DE');
  assert.equal(getValidRegionId('xx'), '');
  assert.equal(getValidRegionId(null), '');
  assert.equal(getRegion('XX').id, '');
  assert.equal(getRegion('JP').hl, 'ja');
});

test('regionLanguage builds Accept-Language without leaking invalid chars', () => {
  assert.equal(regionLanguage(''), '');
  assert.equal(regionLanguage('RU'), 'ru,en;q=0.8');
  assert.equal(regionLanguage('BR'), 'pt-BR,pt;q=0.9,en;q=0.8');
  assert.equal(regionLanguage('US'), 'en');
});

test('withRegionParams sets gl/hl on YouTube URLs only for explicit regions', () => {
  const url = 'https://www.youtube.com/youtubei/v1/browse?key=ABC&prettyPrint=false';
  assert.equal(withRegionParams(url, ''), url);
  const next = withRegionParams(url, 'DE');
  const parsed = new URL(next);
  assert.equal(parsed.hostname, 'www.youtube.com');
  assert.equal(parsed.searchParams.get('gl'), 'DE');
  assert.equal(parsed.searchParams.get('hl'), 'de');
  assert.equal(parsed.searchParams.get('key'), 'ABC');
  const replaced = new URL(withRegionParams(next, 'JP'));
  assert.equal(replaced.searchParams.get('gl'), 'JP');
  assert.equal(replaced.searchParams.get('hl'), 'ja');
  assert.equal(withRegionParams('not-a-url', 'US'), 'not-a-url');
});

test('withRegionBody updates Innertube client gl/hl preserving other fields', () => {
  const body = JSON.stringify({ context: { client: { clientName: 'WEB', gl: 'RU' }, user: { lockedSafetyMode: false } }, videoId: 'abc' });
  assert.equal(withRegionBody(body, ''), body);
  const out = JSON.parse(withRegionBody(body, 'US'));
  assert.equal(out.context.client.gl, 'US');
  assert.equal(out.context.client.hl, 'en');
  assert.equal(out.context.client.clientName, 'WEB');
  assert.equal(out.context.user.lockedSafetyMode, false);
  assert.equal(out.videoId, 'abc');
  assert.throws(() => withRegionBody('{bad', 'US'));
});

test('applyRegionPref keeps other PREF keys and clears gl/hl on AUTO', () => {
  const pref = 'f2=8000000&autoplay=1&gl=RU&hl=ru';
  const de = applyRegionPref(pref, 'DE');
  assert.ok(de.includes('f2=8000000'));
  assert.ok(de.includes('autoplay=1'));
  assert.ok(de.includes('gl=DE'));
  assert.ok(de.includes('hl=de'));
  assert.equal(applyRegionPref(de, ''), 'f2=8000000&autoplay=1');
});
