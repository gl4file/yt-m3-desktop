'use strict';

// Localization bindings for the mod Drawer.
// Scans [data-i18n] nodes and rewrites their text from the active language
// dictionary. Menu buttons refresh through the registered refs so the
// selected option label follows the language too.

function createI18nBindings({ t, getLanguage, getMenuRefs } = {}) {
  if (typeof t !== 'function') throw new Error('createI18nBindings requires t(lang, key)');
  function applyLocalization() {
    const lang = typeof getLanguage === 'function' ? getLanguage() : 'ru';
    for (const el of document.querySelectorAll('[data-i18n]')) {
      const key = el.dataset.i18n;
      el.textContent = t(lang, key);
      if (el.matches('input, select')) el.setAttribute('aria-label', t(lang, key));
    }
    if (typeof getMenuRefs === 'function') {
      for (const ref of getMenuRefs().values()) ref.refresh();
    }
  }
  return { applyLocalization };
}

module.exports = { createI18nBindings };
