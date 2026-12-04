/**
 * Callistox — server-side GUARD for every Apps Script web app that writes to a Google Sheet.
 * Paste this file into BOTH Apps Script projects (the waitlist one and the forms one),
 * then make the first lines of each doPost(e) exactly:
 *
 *     var denied = guard_(e);
 *     if (denied) return denied;
 *
 * What it does, before anything touches the sheet:
 *   1. Honeypot            – bots that fill the hidden "website" field get a fake "success" and nothing is written.
 *   2. Cloudflare Turnstile – the token from the pop-up is verified with Cloudflare using the SECRET key,
 *                             and the hostname must be callistox.net. No token / bad token = nothing written.
 *                             (Tokens are single-use, so a captured request cannot be replayed.)
 *   3. Rate limits         – global per-minute cap + one submission per email/form per minute.
 *   4. Input hygiene       – control characters removed, lengths capped, e-mail format checked, and every cell that
 *                             starts with = + - @ is neutralised (spreadsheet formula injection).
 *   5. No internals leaked – callers get generic messages; the real reason goes to the Apps Script log only.
 *
 * ONE-TIME SETUP
 *   Project Settings (gear) > Script properties > Add:   TURNSTILE_SECRET = <your Turnstile SECRET key>
 *   The secret never goes into the website files, GitHub, or a chat. (If it was ever pasted anywhere, rotate it in Cloudflare.)
 *   Then: Deploy > Manage deployments > pencil > Version: New version > Deploy.
 *   Deployment settings must be:  Execute as: Me   |   Who has access: Anyone   (needed for a public form;
 *   the SPREADSHEET itself stays private — never share it by link).
 */
var GUARD_ = {
  HOSTS: ['callistox.net', 'www.callistox.net'],   // add 'localhost' while testing, then remove it
  GLOBAL_PER_MIN: 40,                              // all forms together
  SAME_KEY_SEC: 60,                                // same email + same form
  MAX_FIELD: 1000,
  LONG_FIELDS: { message: 5000, note: 2000, use: 2000 },
  SKIP: { 'cf-turnstile-response': 1 }
};

function guard_(e) {
  try {
    var p = (e && e.parameter) || {};

    // 1) honeypot — pretend everything went fine
    if (p.website) return gjson_({ result: 'success' });

    // 2) Turnstile
    var token = String(p['cf-turnstile-response'] || '');
    if (!token || token.length > 2048) return gdeny_('Verification failed', 'missing token');
    var secret = PropertiesService.getScriptProperties().getProperty('TURNSTILE_SECRET');
    if (!secret) return gdeny_('Service not configured', 'TURNSTILE_SECRET is not set');
    var r = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'post', muteHttpExceptions: true, payload: { secret: secret, response: token }
    });
    var v = JSON.parse(r.getContentText() || '{}');
    if (!v.success) return gdeny_('Verification failed', 'turnstile: ' + (v['error-codes'] || []).join(','));
    if (GUARD_.HOSTS.indexOf(String(v.hostname || '').toLowerCase()) < 0) return gdeny_('Verification failed', 'hostname ' + v.hostname);

    // 3) rate limits
    var cache = CacheService.getScriptCache(), lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      var minute = 'rl:' + Math.floor(Date.now() / 60000);
      var n = Number(cache.get(minute) || 0) + 1;
      if (n > GUARD_.GLOBAL_PER_MIN) return gdeny_('Too many requests, please try again shortly', 'global rate limit');
      cache.put(minute, String(n), 120);
      var email = String(p.email || '').trim().toLowerCase();
      if (email) {
        var dig = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(p.form || '') + '|' + email));
        if (cache.get('em:' + dig)) return gjson_({ result: 'success' });          // duplicate within a minute: silently ignore
        cache.put('em:' + dig, '1', GUARD_.SAME_KEY_SEC);
      }
    } finally { try { lock.releaseLock(); } catch (_) {} }

    // 4) clean the values in place, so the sheet code below only ever sees safe strings
    for (var k in p) {
      if (GUARD_.SKIP[k]) { delete e.parameter[k]; continue; }
      var max = GUARD_.LONG_FIELDS[k] || GUARD_.MAX_FIELD;
      var s = String(p[k] == null ? '' : p[k]).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;                                       // formula injection
      e.parameter[k] = s;
    }
    if (p.email && !/^[^\s@'][^\s@]*@[^\s@]+\.[^\s@]{2,}$/.test(e.parameter.email)) return gdeny_('Invalid email', 'bad email');
    return null;                                                                      // all good: carry on writing
  } catch (err) {
    return gdeny_('Something went wrong', 'guard exception: ' + err);
  }
}

function gdeny_(publicMsg, reason) { console.warn('guard_ denied: ' + reason); return gjson_({ result: 'error', message: publicMsg }); }
function gjson_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
