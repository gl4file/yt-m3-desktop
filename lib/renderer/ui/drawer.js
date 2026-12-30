'use strict';

// Drawer open/close controller for the mod's panels.
// role=dialog + aria-modal, focus-trap while open, focus returned to the
// element that opened the drawer. All DOM access goes through the injected
// document-like object so the logic is unit-testable without a browser.

function createDrawerController({
  modDrawerId = 'yt-mod-m3-drawer',
  plugDrawerId = 'yt-mod-m3-plugins-drawer',
  backdropId = 'yt-mod-m3-backdrop',
  buttonIds = [],
  translations = {}
} = {}) {
  let lastTrigger = null;
  let trapHandler = null;

  const focusables = (root) =>
    [
      ...root.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ].filter((el) => el.getClientRects().length || el === document.activeElement);

  function installTrap(root) {
    removeTrap();
    trapHandler = (event) => {
      if (event.key !== 'Tab' || !root.classList.contains('open')) return;
      const items = focusables(root);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', trapHandler, true);
  }

  function removeTrap() {
    if (trapHandler) {
      document.removeEventListener('keydown', trapHandler, true);
      trapHandler = null;
    }
  }

  function markDialog(el, label) {
    if (!el) return;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    if (label) el.setAttribute('aria-label', label);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  }

  function decorateCloseButtons(roots, closeLabel) {
    for (const root of roots) {
      if (!root) continue;
      const btn = root.querySelector('.m3-close');
      if (btn) {
        btn.setAttribute('aria-label', closeLabel || 'Close');
        btn.title = closeLabel || 'Close';
      }
    }
  }

  function open(which, trigger) {
    const modDrawer = document.getElementById(modDrawerId);
    const plugDrawer = document.getElementById(plugDrawerId);
    const backdrop = document.getElementById(backdropId);
    if (!modDrawer || !plugDrawer || !backdrop) return;
    if (trigger) lastTrigger = trigger;

    const guide = document.querySelector('ytd-guide-renderer');
    const rect = guide && guide.getBoundingClientRect();
    const left = rect && rect.width > 100 ? `${Math.round(rect.right + 12)}px` : '88px';
    modDrawer.style.left = left;
    plugDrawer.style.left = left;

    const showMod = which === 'mod' && !modDrawer.classList.contains('open');
    const showPlug = which === 'plugins' && !plugDrawer.classList.contains('open');
    modDrawer.classList.toggle('open', showMod);
    plugDrawer.classList.toggle('open', showPlug);
    backdrop.classList.toggle('open', showMod || showPlug);

    for (const id of buttonIds) {
      const el = document.getElementById(id);
      if (!el) continue;
      const active = (id.includes('mod') && showMod) || (id.includes('plug') && showPlug);
      el.classList.toggle('active', active);
      el.setAttribute('aria-expanded', String(active));
    }

    markDialog(modDrawer, translations.modDialogLabel);
    markDialog(plugDrawer, translations.pluginsDialogLabel);
    decorateCloseButtons([modDrawer, plugDrawer], translations.closeLabel);

    const activeRoot = showMod ? modDrawer : showPlug ? plugDrawer : null;
    if (activeRoot) {
      installTrap(activeRoot);
      const first = focusables(activeRoot)[0] || activeRoot.querySelector('.m3-close');
      if (first) first.focus();
    } else {
      removeTrap();
      restoreFocus();
    }
  }

  function restoreFocus() {
    const target = lastTrigger && document.contains(lastTrigger) ? lastTrigger : null;
    if (target && typeof target.focus === 'function') target.focus();
    lastTrigger = null;
  }

  function close() {
    document.getElementById(modDrawerId)?.classList.remove('open');
    document.getElementById(plugDrawerId)?.classList.remove('open');
    document.getElementById(backdropId)?.classList.remove('open');
    for (const id of buttonIds) {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('active');
        el.setAttribute('aria-expanded', 'false');
      }
    }
    removeTrap();
    restoreFocus();
  }

  return { open, close, markDialog, decorateCloseButtons, focusables, restoreFocus };
}

module.exports = { createDrawerController };
