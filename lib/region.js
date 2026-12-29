'use strict';

// Region emulation for YouTube inside the mod (no third-party VPN).
// Sets YouTube's own region/locale signals: gl/hl in Innertube requests,
// PREF cookie and Accept-Language. It does NOT change the real IP address,
// so copyright blocks enforced by IP may still apply.

const REGIONS = Object.freeze([
  { id: '', code: 'AUTO', label: 'Авто (по IP)', hl: '' },
  { id: 'RU', code: 'RU', label: 'Россия', hl: 'ru' },
  { id: 'UA', code: 'UA', label: 'Украина', hl: 'uk' },
  { id: 'US', code: 'US', label: 'США', hl: 'en' },
  { id: 'GB', code: 'GB', label: 'Великобритания', hl: 'en' },
  { id: 'DE', code: 'DE', label: 'Германия', hl: 'de' },
  { id: 'FR', code: 'FR', label: 'Франция', hl: 'fr' },
  { id: 'ES', code: 'ES', label: 'Испания', hl: 'es' },
  { id: 'IT', code: 'IT', label: 'Италия', hl: 'it' },
  { id: 'PL', code: 'PL', label: 'Польша', hl: 'pl' },
  { id: 'NL', code: 'NL', label: 'Нидерланды', hl: 'nl' },
  { id: 'TR', code: 'TR', label: 'Турция', hl: 'tr' },
  { id: 'KZ', code: 'KZ', label: 'Казахстан', hl: 'ru' },
  { id: 'BY', code: 'BY', label: 'Беларусь', hl: 'ru' },
  { id: 'JP', code: 'JP', label: 'Япония', hl: 'ja' },
  { id: 'KR', code: 'KR', label: 'Корея', hl: 'ko' },
  { id: 'IN', code: 'IN', label: 'Индия', hl: 'hi' },
  { id: 'BR', code: 'BR', label: 'Бразилия', hl: 'pt-BR' },
  { id: 'CA', code: 'CA', label: 'Канада', hl: 'en' }
]);

function getValidRegionId(id) {
  const clean = String(id || '').trim().toUpperCase();
  return REGIONS.some((r) => r.id === clean) ? clean : '';
}

function getRegion(id) {
  const clean = getValidRegionId(id);
  return REGIONS.find((r) => r.id === clean) || REGIONS[0];
}

function regionLanguage(id) {
  const region = getRegion(id);
  if (!region.hl) return '';
  const primary = region.hl;
  const base = primary.split('-')[0];
  const parts = [primary];
  if (base !== primary) parts.push(`${base};q=0.9`);
  if (base !== 'en') parts.push('en;q=0.8');
  return parts.join(',');
}

function withRegionParams(url, id) {
  const region = getRegion(id);
  if (!region.id || typeof url !== 'string') return url;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  parsed.searchParams.set('gl', region.id);
  parsed.searchParams.set('hl', region.hl);
  return parsed.toString();
}

function withRegionBody(bodyText, id) {
  const region = getRegion(id);
  if (!region.id || typeof bodyText !== 'string') return bodyText;
  const data = JSON.parse(bodyText);
  if (!data || typeof data !== 'object') return bodyText;
  if (data.context && data.context.client && typeof data.context.client === 'object') {
    data.context.client.gl = region.id;
    data.context.client.hl = region.hl;
  }
  if ('gl' in data) data.gl = region.id;
  if ('hl' in data) data.hl = region.hl;
  return JSON.stringify(data);
}

function applyRegionPref(prefValue, id) {
  const region = getRegion(id);
  const pairs = String(prefValue || '')
    .split('&')
    .filter(Boolean)
    .filter((pair) => !/^(gl|hl)=/.test(pair));
  if (region.id) {
    pairs.push(`gl=${region.id}`);
    pairs.push(`hl=${region.hl}`);
  }
  return pairs.join('&');
}

module.exports = {
  REGIONS,
  getValidRegionId,
  getRegion,
  regionLanguage,
  withRegionParams,
  withRegionBody,
  applyRegionPref
};
