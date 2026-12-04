/* =========================================================
   CAL — human check (Cloudflare Turnstile) in a pop-up dialog.
   The robot check is NOT on the page. It is created only after the
   visitor presses a form's button, and removed when the dialog closes.

   CALGuard.verify()  -> Promise<string|null>   token, or null if cancelled
                         ('' when no site key is configured: dev mode)
   CALGuard.success() -> shows the green tick, then closes
   CALGuard.fail(msg) -> shows an error with a Close button
========================================================= */
(function () {
  'use strict';
  var CFG = window.CAL_CONFIG || {};
  var KEY = CFG.TURNSTILE_SITE_KEY || '';
  var GENERIC = 'Something went wrong. Please try again.';
  var root, slot, card, widget = null, pending = null, lastFocus = null, apiPromise = null, closeTimer = 0;

  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

  function loadApi() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (apiPromise) return apiPromise;
    apiPromise = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true; s.defer = true;
      s.onload = function () { window.turnstile ? res(window.turnstile) : rej(new Error('turnstile')); };
      s.onerror = function () { apiPromise = null; rej(new Error('load')); };
      document.head.appendChild(s);
    });
    return apiPromise;
  }

  function build() {
    if (root) return;
    root = el('div', 'cg');
    root.hidden = true;
    root.innerHTML =
      '<div class="cg-card" role="dialog" aria-modal="true" aria-label="Human verification" tabindex="-1">' +
        '<button class="cg-x" type="button" aria-label="Close"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '<div class="cg-verify">' +
          '<div class="cg-box"><div class="cg-slot"></div><div class="cg-load">Loading check\u2026</div></div>' +
        '</div>' +
        '<div class="cg-state cg-sending" role="status"><span class="cg-spin" aria-hidden="true"></span><b>Sending\u2026</b></div>' +
        '<div class="cg-state cg-ok" role="status"><svg class="cg-tick" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><path d="M20 33l8 8 16-17"/></svg><b>Sent</b><span class="cg-okmsg">Thank you \u2014 we\u2019ve got it.</span></div>' +
        '<div class="cg-state cg-bad" role="alert"><svg class="cg-warn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg><span class="cg-badmsg"></span><button class="cg-btn" type="button">Close</button></div>' +
      '</div>';
    document.body.appendChild(root);
    card = root.querySelector('.cg-card');
    slot = root.querySelector('.cg-slot');
    root.querySelector('.cg-x').addEventListener('click', cancel);
    root.querySelector('.cg-btn').addEventListener('click', function () { close(); });
    root.addEventListener('mousedown', function (e) { if (e.target === root) cancel(); });
    document.addEventListener('keydown', function (e) {
      if (root.hidden) return;
      if (e.key === 'Escape') { cancel(); return; }
      if (e.key === 'Tab') {
        var f = card.querySelectorAll('button:not([hidden]),iframe,[tabindex="0"]');
        f = Array.prototype.filter.call(f, function (n) { return n.offsetParent !== null; });
        if (!f.length) { e.preventDefault(); card.focus(); return; }
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === card)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* Turnstile error codes -> a message that says what to fix (shown in the dialog + console) */
  function explain(code) {
    try { console.warn('[CALGuard] Turnstile error', String(code || '')); } catch (e) {}   // details only in the console
    return GENERIC;
  }

  function state(s) { root.setAttribute('data-state', s); }

  function removeWidget() {
    if (widget !== null && window.turnstile) { try { window.turnstile.remove(widget); } catch (e) {} }
    widget = null; if (slot) slot.innerHTML = '';
  }

  function settle(v) { var p = pending; pending = null; if (p) p(v); }

  function cancel() {
    var s = root.getAttribute('data-state');
    if (s === 'sending' || s === 'ok') return;
    close();
  }

  function close() {
    clearTimeout(closeTimer);
    if (!root || root.hidden) return;
    root.hidden = true; removeWidget(); settle(null);
    document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function showError(msg) {
    root.querySelector('.cg-badmsg').textContent = msg;
    state('bad'); root.querySelector('.cg-btn').focus();
  }

  function verify() {
    if (!KEY) return Promise.resolve('');
    if (!/^[0-9]x[A-Za-z0-9_-]{16,}$/.test(KEY)) { try { console.warn('[CALGuard] TURNSTILE_SITE_KEY looks malformed'); } catch (e) {} }            // not configured yet: forms keep working, the server decides
    build();
    if (!root.hidden) return Promise.resolve(null);
    return new Promise(function (resolve) {
      pending = resolve; lastFocus = document.activeElement;
      state('verify'); root.hidden = false; removeWidget();
      document.documentElement.style.overflow = 'hidden';
      card.focus();
      loadApi().then(function (ts) {
        if (root.hidden || root.getAttribute('data-state') !== 'verify') return;
        var dark = document.documentElement.dataset.theme === 'dark';
        widget = ts.render(slot, {
          sitekey: KEY, theme: dark ? 'dark' : 'light', appearance: 'always', language: 'auto',
          callback: function (token) { state('sending'); settle(token); },
          'expired-callback': function () { try { ts.reset(widget); } catch (e) {} },
          'timeout-callback': function () { try { ts.reset(widget); } catch (e) {} },
          'error-callback': function (code) { settle(null); showError(explain(code)); return true; }
        });
      }).catch(function () { settle(null); showError(GENERIC); });
    });
  }

  function success(msg) {
    if (!root || root.hidden) return;
    if (msg) root.querySelector('.cg-okmsg').textContent = msg;
    state('ok');
    clearTimeout(closeTimer); closeTimer = setTimeout(close, 1900);
  }

  function fail(msg) {
    if (!root || root.hidden) return;
    showError(GENERIC);
  }

  window.CALGuard = { verify: verify, success: success, fail: fail };
})();
