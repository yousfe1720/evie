/* Waitlist countdown: closes at 00:00 on 11 Dec 2026, Warsaw time (CET, UTC+1).
   At that moment the email field is replaced by the closed message. */
(function () {
  var CLOSE_AT = Date.UTC(2026, 11, 10, 23, 0, 0); // 11 Dec 2026 00:00 Europe/Warsaw
  var form = document.getElementById('join');
  var cd = document.getElementById('wl-cd');
  var closed = document.getElementById('wl-closed');
  if (!cd || !closed) return;
  var el = {
    d: document.getElementById('wl-d'),
    h: document.getElementById('wl-h'),
    m: document.getElementById('wl-m'),
    s: document.getElementById('wl-s')
  };
  var timer = null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function showClosed() {
    if (timer) clearInterval(timer);
    if (form) form.hidden = true;
    cd.hidden = true;
    closed.hidden = false;
  }

  function tick() {
    var left = CLOSE_AT - Date.now();
    if (left <= 0) { showClosed(); return; }
    var sec = Math.floor(left / 1000);
    el.d.textContent = pad(Math.floor(sec / 86400));
    el.h.textContent = pad(Math.floor((sec % 86400) / 3600));
    el.m.textContent = pad(Math.floor((sec % 3600) / 60));
    el.s.textContent = pad(sec % 60);
  }

  if (CLOSE_AT - Date.now() <= 0) { showClosed(); return; }
  tick();
  timer = setInterval(tick, 1000);
})();
