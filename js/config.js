/* =========================================================
   CAL — site configuration
   Everything you are expected to edit lives here.
========================================================= */
window.CAL_CONFIG = {
  /* HUMAN CHECK — Cloudflare Turnstile SITE key (public by design; safe in the browser).
     The SECRET key must NEVER be put in this folder: it lives only in Apps Script > Project Settings > Script properties (TURNSTILE_SECRET).
     In Cloudflare, add callistox.net and www.callistox.net to the widget's hostnames. Leave empty to disable the pop-up. */
  TURNSTILE_SITE_KEY: "0x4AAAAAAGfF68evNemD4dq6",

  /* MICROSOFT CLARITY project id — loaded ONLY after the visitor accepts Analytics cookies. */
  CLARITY_ID: "znl93st35z",

  /* WAITLIST: POSTs {email, use, consent, source, form} (form-encoded) to the Google Apps Script
     web app that writes into the same Google Sheet used by the evie project.
     Leave empty until a real backend exists. While empty, the form will
     say clearly that registration is not connected — it never fakes success. */
  WAITLIST_ENDPOINT: "https://script.google.com/macros/s/AKfycbzCyCs2UXGJARO1bCbz1tz_Msrb11f4mebto39H3LPj-aLeT8HCGmUmVqc4pwfUTmVV/exec",

  /* CONTACT / SALES + POST ABOUT US now go to the forms Google Apps Script (see docs/apps-script-forms.gs).
     The waitlist keeps its own endpoint above. */
  /* CONTACT / SALES: POST {name, email, company, topic, message, source}.
     Leave empty until connected. */
  CONTACT_ENDPOINT: "https://script.google.com/macros/s/AKfycbzLjHeGNP4CJZCZA2YD3npcXzqS4wqiuzS0a3tLOZcABtxaSZysHKTobCx8Wox1xbs/exec",

  /* POST ABOUT US: POSTs the waitlist-style fields (email, use, consent, source, form) and also link, name, platform, ref and note.
     `form` is "post-about-us" and `use` carries a one-line summary, so rows land in the existing columns even before the script is extended. */
  POST_ENDPOINT: "https://script.google.com/macros/s/AKfycbzLjHeGNP4CJZCZA2YD3npcXzqS4wqiuzS0a3tLOZcABtxaSZysHKTobCx8Wox1xbs/exec",

  /* Optional direct inbox shown on the contact page as a fallback link.
     Leave empty to hide it. Example: "sales@your-domain.com" */
  SALES_EMAIL: "",

  /* "Deploy CAL to your system" button (final scroll slide). Point this at the real installer / setup page when it exists. */
  DEPLOY_URL: "#join",

  /* OFFICIAL VIDEO — swap these paths to replace the video without touching the layout.
     (The supplied file currently carries evie branding — replace with the CAL film when ready.) */
  MEDIA: {
    video: "assets/video/cal-hero.mp4",
    poster: "assets/video/poster.jpg",
    captions: "assets/captions/cal-video.en.vtt",
    title: "CAL — product film"
  }
};
