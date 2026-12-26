// Quote form delivery. Static hosting has no backend, so the form talks to a small Apps Script
// web app in the company Google account (antouan@novacom.bg): it emails the client a confirmation
// (BCC to the company), archives the request in a Google Form and answers {ok:true|false}, which the
// site turns into a success / failure message. Requests need a sign-in (Google or an email code), so there
// is no path around the endpoint: if it cannot be reached, the form shows the phone and a mailto: link.
//
// Apps Script project: "novacom.bg – формуляр за оферта (потвърждение до клиента)" (script.google.com,
// account antouan@novacom.bg); source: apps-script/quote-form.gs. Redeploy there → new /exec URL → paste it into `endpoint`.
// Google reCAPTCHA v2 ("I'm not a robot") site key, created in the company Google account; the secret lives only
// in the Apps Script properties (RECAPTCHA_SECRET). Empty string disables the widget on the site.
export const RECAPTCHA_SITE_KEY = "6Lf9QdMtAAAAAFb-Duc9iRmg0Sl6xnr6SpdmtoHO";

// OAuth client ID (type "Web application") from the company Google Cloud project. Public by design; the same
// value is in the Apps Script properties (GOOGLE_CLIENT_ID), which reject sign-ins issued for anyone else.
export const GOOGLE_CLIENT_ID = "920863698197-m0tmd5drku0t6r8d36vbu277lj00ltko.apps.googleusercontent.com";

export const QUOTE_ENDPOINT = "https://script.google.com/macros/s/AKfycbw516obzB99u0jVMwyx9Cn1ZZ_FYjUMb1r39HASip2yKDwC1izQuTPn_ZpVukvz-VeE/exec";
