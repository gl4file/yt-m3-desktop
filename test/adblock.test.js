'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isAdHost,
  shouldBlockRequest,
  stripAdPlacements,
  isPlayerResponseUrl,
  parsePlayerResponse,
  MAX_RESPONSE_BYTES
} = require('../lib/adblock.js');

test('isAdHost matches exact and subdomains only', () => {
  assert.equal(isAdHost('doubleclick.net'), true);
  assert.equal(isAdHost('ads.doubleclick.net'), true);
  assert.equal(isAdHost('notdoubleclick.net'), false);
  assert.equal(isAdHost('doubleclick.net.evil.example'), false);
  assert.equal(isAdHost('www.youtube.com'), false);
  assert.equal(isAdHost(''), false);
});

test('shouldBlockRequest respects hideAds toggle', () => {
  assert.equal(shouldBlockRequest('https://ads.doubleclick.net/x.js', true), true);
  assert.equal(shouldBlockRequest('https://ads.doubleclick.net/x.js', false), false);
  assert.equal(shouldBlockRequest('https://www.youtube.com/', true), false);
  assert.equal(shouldBlockRequest('not-a-url', true), false);
});

test('stripAdPlacements empties only known ad arrays', () => {
  const input = {
    videoDetails: { title: 'keep me' },
    adPlacements: [{ adPlacementRenderer: {} }],
    adSlots: [{}],
    playerAds: []
  };
  const { data, changed } = stripAdPlacements(input);
  assert.equal(changed, true);
  assert.deepEqual(data.adPlacements, []);
  assert.deepEqual(data.adSlots, []);
  assert.deepEqual(data.playerAds, []);
  assert.equal(data.videoDetails.title, 'keep me');
  assert.equal(input.adPlacements.length, 1, 'input is not mutated');
});

test('stripAdPlacements is a no-op without ad arrays', () => {
  const input = { videoDetails: { title: 'x' } };
  const { data, changed } = stripAdPlacements(input);
  assert.equal(changed, false);
  assert.equal(data.videoDetails.title, 'x');
  assert.equal(stripAdPlacements(null).changed, false);
  assert.equal(stripAdPlacements([1, 2]).changed, false);
});

test('isPlayerResponseUrl accepts only the exact youtubei player endpoint', () => {
  assert.equal(isPlayerResponseUrl('https://www.youtube.com/youtubei/v1/player?key=x'), true);
  assert.equal(isPlayerResponseUrl('https://www.youtube.com/youtubei/v1/player/'), false);
  assert.equal(isPlayerResponseUrl('https://evil.example/youtubei/v1/player'), false);
  assert.equal(isPlayerResponseUrl('https://www.youtube.com/watch?v=x'), false);
  assert.equal(isPlayerResponseUrl('garbage'), false);
});

test('parsePlayerResponse rejects non-objects and oversized bodies', () => {
  assert.deepEqual(parsePlayerResponse('{"a":1}'), { a: 1 });
  assert.equal(parsePlayerResponse('[]'), null);
  assert.equal(parsePlayerResponse('"text"'), null);
  assert.equal(parsePlayerResponse('not json'), null);
  assert.equal(parsePlayerResponse(42), null);
  assert.equal(parsePlayerResponse(' '.repeat(MAX_RESPONSE_BYTES + 1)), null);
});
