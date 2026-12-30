'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hasJsonContentType, processPlayerResponse, MAX_RESPONSE_BYTES } = require('../lib/adblock.js');

const PLAYER_URL = 'https://www.youtube.com/youtubei/v1/player?key=test';
const JSON_HEADERS = [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }];

const b64 = (value) => Buffer.from(JSON.stringify(value), 'utf8').toString('base64');

test('hasJsonContentType matches case-insensitively', () => {
  assert.equal(hasJsonContentType(JSON_HEADERS), true);
  assert.equal(hasJsonContentType([{ name: 'content-type', value: 'APPLICATION/JSON' }]), true);
  assert.equal(hasJsonContentType([{ name: 'Content-Type', value: 'text/html' }]), false);
  assert.equal(hasJsonContentType([]), false);
  assert.equal(hasJsonContentType(null), false);
  assert.equal(hasJsonContentType([{ value: 'application/json' }]), false);
});

test('processPlayerResponse strips ads only on exact player endpoint', () => {
  const body = b64({
    videoDetails: { title: 'keep' },
    adPlacements: [{ adPlacementRenderer: {} }],
    adSlots: [{}]
  });
  const hit = processPlayerResponse({ url: PLAYER_URL, headers: JSON_HEADERS, bodyBase64: body, hideAds: true });
  assert.equal(hit.action, 'fulfill');
  const parsed = JSON.parse(hit.body);
  assert.deepEqual(parsed.adPlacements, []);
  assert.deepEqual(parsed.adSlots, []);
  assert.equal(parsed.videoDetails.title, 'keep');

  const wrongUrl = processPlayerResponse({
    url: 'https://evil.example/youtubei/v1/player?key=test',
    headers: JSON_HEADERS,
    bodyBase64: body,
    hideAds: true
  });
  assert.equal(wrongUrl.action, 'continue');
});

test('processPlayerResponse passes through when hideAds is off', () => {
  const body = b64({ adPlacements: [{}] });
  const decision = processPlayerResponse({ url: PLAYER_URL, headers: JSON_HEADERS, bodyBase64: body, hideAds: false });
  assert.equal(decision.action, 'continue');
});

test('processPlayerResponse passes through non-JSON and invalid bodies', () => {
  const html = Buffer.from('<html>nope</html>', 'utf8').toString('base64');
  assert.equal(
    processPlayerResponse({ url: PLAYER_URL, headers: JSON_HEADERS, bodyBase64: html, hideAds: true }).action,
    'continue'
  );
  const arrayBody = Buffer.from('[1,2,3]', 'utf8').toString('base64');
  assert.equal(
    processPlayerResponse({ url: PLAYER_URL, headers: JSON_HEADERS, bodyBase64: arrayBody, hideAds: true }).action,
    'continue'
  );
  const htmlHeaders = [{ name: 'Content-Type', value: 'text/html' }];
  const adBody = b64({ adPlacements: [{}] });
  assert.equal(
    processPlayerResponse({ url: PLAYER_URL, headers: htmlHeaders, bodyBase64: adBody, hideAds: true }).action,
    'continue'
  );
});

test('processPlayerResponse passes through when nothing to strip', () => {
  const body = b64({ videoDetails: { title: 'no ads here' }, adPlacements: [] });
  const decision = processPlayerResponse({ url: PLAYER_URL, headers: JSON_HEADERS, bodyBase64: body, hideAds: true });
  assert.equal(decision.action, 'continue');
});

test('processPlayerResponse rejects oversized bodies', () => {
  const bigTitle = 'x'.repeat(MAX_RESPONSE_BYTES + 16);
  const body = b64({ videoDetails: { title: bigTitle }, adPlacements: [{}] });
  const decision = processPlayerResponse({ url: PLAYER_URL, headers: JSON_HEADERS, bodyBase64: body, hideAds: true });
  assert.equal(decision.action, 'continue');
});

test('processPlayerResponse fails open with a warning on bad bodies', () => {
  const warnings = [];
  const logger = { warn: (m) => warnings.push(m) };
  const html = Buffer.from('<html>x</html>', 'utf8').toString('base64');
  const bad = processPlayerResponse({
    url: PLAYER_URL,
    headers: JSON_HEADERS,
    bodyBase64: html,
    hideAds: true,
    logger
  });
  assert.equal(bad.action, 'continue');
  assert.equal(warnings.length, 1, 'parse failure must be logged exactly once');

  const noBody = processPlayerResponse({
    url: PLAYER_URL,
    headers: JSON_HEADERS,
    bodyBase64: undefined,
    hideAds: true,
    logger
  });
  assert.equal(noBody.action, 'continue');
  assert.equal(warnings.length, 2, 'missing body must warn and continue');

  // The logger itself failing must never break the decision.
  const throwingLogger = {
    warn: () => {
      throw new Error('logger exploded');
    }
  };
  const stillContinue = processPlayerResponse({
    url: PLAYER_URL,
    headers: JSON_HEADERS,
    bodyBase64: html,
    hideAds: true,
    logger: throwingLogger
  });
  assert.equal(stillContinue.action, 'continue');
});
