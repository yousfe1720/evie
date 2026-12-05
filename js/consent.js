/* =========================================================
   CAL — cookie settings card + consent-gated analytics.
   Nothing optional runs until the visitor says yes:
     Necessary : always on (security, theme, form delivery)
     Analytics : Microsoft Clarity — loaded ONLY after "Analytics" is on
     Marketing : no marketing tools are used on this site yet (switch is stored for the future)
   The choice is kept in localStorage ("cal-consent") and can be changed any time
   from any element with the attribute  data-cookie-settings  (see footer).
========================================================= */
(function () {
  'use strict';
  var CFG = window.CAL_CONFIG || {};
  var CLARITY_ID = CFG.CLARITY_ID || '';
  var STORE = 'cal-consent', VER = 1;

  /* where the site root is, so the policy link works from every folder */
  var me = document.currentScript, ROOT = '/';
  try { ROOT = new URL('../', me.src).pathname; } catch (e) {}
  var POLICY = ROOT + 'privacy-policy/index.html#s9';

  function read() {
    try { var v = JSON.parse(localStorage.getItem(STORE)); if (v && v.v === VER && typeof v.a === 'boolean') return v; } catch (e) {}
    return null;
  }
  function write(a, m) { try { localStorage.setItem(STORE, JSON.stringify({ v: VER, a: a, m: m, t: Date.now() })); } catch (e) {} }

  /* ---------- Microsoft Clarity (consent-gated) ---------- */
  var clarityOn = false;
  function startClarity() {
    if (!CLARITY_ID || clarityOn) return;
    clarityOn = true;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CLARITY_ID);
    try { window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' }); } catch (e) {}
  }
  function stopClarity() {
    if (!clarityOn && !window.clarity) return;
    try { window.clarity('consent', false); } catch (e) {}
    var host = location.hostname, parts = host.split('.'), bases = [host];
    if (parts.length > 2) bases.push(parts.slice(-2).join('.'));
    ['_clck', '_clsk', 'CLID', 'ANONCHK', 'MR', 'MUID', 'SM'].forEach(function (n) {
      bases.forEach(function (d) {
        document.cookie = n + '=; Max-Age=0; path=/; domain=.' + d;
        document.cookie = n + '=; Max-Age=0; path=/; domain=' + d;
      });
      document.cookie = n + '=; Max-Age=0; path=/';
    });
    clarityOn = false;
  }
  function apply(c) { if (c && c.a) startClarity(); else stopClarity(); }

  /* ---------- the card ---------- */
  var box, current = read();

  function html() {
    return '' +
    '<div class="ck-view" data-v="main">' +
      '<h2 id="ck-t">Cookie settings</h2>' +
      '<p>We use cookies to keep the site secure and working and, only if you agree, to understand how it is used so we can improve it. You can read our Cookie Policy <a href="' + POLICY + '">here</a>.</p>' +
      '<button class="ck-btn" type="button" data-act="custom">Customize cookie settings</button>' +
      '<div class="ck-row2"><button class="ck-btn" type="button" data-act="reject">Reject all cookies</button>' +
      '<button class="ck-btn pri" type="button" data-act="accept">Accept all cookies</button></div>' +
    '</div>' +
    '<div class="ck-view" data-v="custom" hidden>' +
      '<div class="ck-head"><button class="ck-back" type="button" data-act="back" aria-label="Back"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><h2>Cookie settings</h2></div>' +
      '<p>Choose which types of cookies we may use. Necessary cookies cannot be turned off because the site needs them to work safely. You can change this at any time from the footer.</p>' +
      opt('Necessary', 'Enables security, anti-bot verification, theme and basic functionality.', 'n', true, true) +
      opt('Analytics', 'Enables tracking of site performance (Microsoft Clarity).', 'a', false, false) +
      opt('Marketing', 'Enables ads personalization and tracking. Not used on this site yet.', 'm', false, false) +
      '<button class="ck-btn pri ck-save" type="button" data-act="save">Save preferences</button>' +
    '</div>';
  }
  function opt(name, desc, key, on, locked) {
    return '<div class="ck-opt"><div><b id="ck-l-' + key + '">' + name + '</b><small>' + desc + '</small></div>' +
      '<div class="ck-sw"><span class="ck-st" data-st="' + key + '">' + (locked ? 'Required' : 'Off') + '</span>' +
      '<button class="ck-tg" type="button" role="switch" data-k="' + key + '" aria-labelledby="ck-l-' + key + '" aria-checked="' + on + '"' + (locked ? ' disabled' : '') + '></button></div></div>';
  }

  function build() {
    if (box) return;
    box = document.createElement('div');
    box.className = 'ck'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Cookie settings');
    box.innerHTML = html();
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act],[data-k]'); if (!t) return;
      if (t.dataset.k) { if (!t.disabled) { setTg(t.dataset.k, t.getAttribute('aria-checked') !== 'true'); } return; }
      var act = t.dataset.act;
      if (act === 'custom') view('custom', true);
      else if (act === 'back') view('main', true);
      else if (act === 'accept') choose(true, true);
      else if (act === 'reject') choose(false, false);
      else if (act === 'save') choose(tg('a'), tg('m'));
    });
  }
  function tg(k) { return box.querySelector('[data-k="' + k + '"]').getAttribute('aria-checked') === 'true'; }
  function setTg(k, on) {
    var b = box.querySelector('[data-k="' + k + '"]'); b.setAttribute('aria-checked', on);
    var s = box.querySelector('[data-st="' + k + '"]'); if (s && k !== 'n') s.textContent = on ? 'On' : 'Off';
  }
  function view(v, focus) {
    box.querySelectorAll('.ck-view').forEach(function (n) { n.hidden = n.dataset.v !== v; });
    if (!focus) return; var f = box.querySelector('.ck-view:not([hidden]) button'); if (f) f.focus({ preventScroll: true });
  }
  function choose(a, m) {
    write(a, m); current = { v: VER, a: a, m: m }; apply(current);
    box.hidden = true;
  }
  function open(startCustom) {
    build();
    setTg('a', !!(current && current.a)); setTg('m', !!(current && current.m));
    box.hidden = false;
    view(startCustom ? 'custom' : 'main', !!startCustom);
  }

  function init() {
    apply(current);
    if (!current) open(false);
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-cookie-settings]'); if (!t) return;
      e.preventDefault(); open(true);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
