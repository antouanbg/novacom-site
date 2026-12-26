// novacom.bg: формуляр за оферта + потвърждение до клиента (BCC до фирмения адрес).
// Run > setup (веднъж): създава Google формуляра (за архив на запитванията) и го отваря без вход.
// Deploy > Web app (Execute as me, Anyone): сайтът праща запитването тук (doPost), скриптът изпраща
// имейла, записва отговора във формуляра и връща {ok:true|false} – сайтът показва успех/неуспех.
var BCC = 'antouan@novacom.bg';
var FROM_NAME = 'Novacom';
var REPLY_TO = 'support@novacom.bg';
// Анти-бот: токен, подписан със секрет от Script Properties (създава се при setup), издаден от doGet(action=token).
// Формата трябва да го върне при POST; приема се между MIN_FILL_MS и MAX_TOKEN_AGE_MS след издаването. Плюс капан "website".
var MIN_FILL_MS = 4000;
var MAX_TOKEN_AGE_MS = 2 * 60 * 60 * 1000;
// Google reCAPTCHA v2 ("Не съм робот"): секретът е в Script Properties (RECAPTCHA_SECRET), не в кода.
var RECAPTCHA_REQUIRED = true;
// Вход преди изпращане (решение 2026-12-26): Google или 6-цифрен код по имейл. И двата дават подписана
// сесия (action=google / code_verify); без нея запитване не се приема. GOOGLE_CLIENT_ID е в Script Properties.
var SESSION_MS = 2 * 60 * 60 * 1000;
var CODE_TTL_S = 10 * 60;
var CODE_MAX_TRIES = 5;
var CODE_PER_HOUR = 5; // кодове към един адрес
var CODE_PER_6H = 100; // кодове общо
var MAIL_RESERVE = 50; // писма от дневния лимит, които остават за самите запитвания

// Секретът на reCAPTCHA е записан в Script Properties (RECAPTCHA_SECRET) на 2026-09-28; при смяна на ключа – Project Settings → Script properties.

// Проверка при Google; връща null ако е ок, иначе причина.
function checkRecaptcha_(response) {
  var secret = PropertiesService.getScriptProperties().getProperty('RECAPTCHA_SECRET');
  if (!secret) return RECAPTCHA_REQUIRED ? 'recaptcha_not_configured' : null;
  if (!response) return 'recaptcha_missing';
  try {
    var res = UrlFetchApp.fetch('https://www.google.com/recaptcha/api/siteverify', { method: 'post', payload: { secret: secret, response: String(response) }, muteHttpExceptions: true });
    var data = JSON.parse(res.getContentText() || '{}');
    if (data.success !== true) return 'recaptcha_failed';
    if (data.hostname && !/(^|\.)novacom\.bg$|^localhost$/.test(String(data.hostname))) return 'recaptcha_hostname';
    return null;
  } catch (err) {
    return 'recaptcha_error';
  }
}

// Тест от редактора: дава разрешение за UrlFetchApp и показва отговора на Google.
function testRecaptcha() {
  Logger.log(checkRecaptcha_('test-token'));
}

var QUESTIONS = [
  ['Име', true], ['Фирма', false], ['Телефон', true], ['Имейл', true],
  ['Тип обект', false], ['Батерия', false], ['Мощност (kWp)', false], ['Населено място', false], ['Съобщение', false]
];
// Полета на сайта -> заглавия във формуляра
var FIELD_MAP = { name: 'Име', company: 'Фирма', phone: 'Телефон', email: 'Имейл', siteType: 'Тип обект', battery: 'Батерия', kwp: 'Мощност (kWp)', location: 'Населено място', message: 'Съобщение' };
var VERIFIED = 'Потвърден чрез';

function setup() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('FORM_ID');
  var form = id ? FormApp.openById(id) : createForm_();
  props.setProperty('FORM_ID', form.getId());
  if (!props.getProperty('TOKEN_SECRET')) props.setProperty('TOKEN_SECRET', Utilities.getUuid() + Utilities.getUuid());
  // Архивът не приема публични отговори: иначе запитване може да влезе направо във формуляра, без вход.
  form.setRequireLogin(true);
  if (!form.getItems().some(function (i) { return i.getTitle() === VERIFIED; })) form.addTextItem().setTitle(VERIFIED);
  form.setAcceptingResponses(true);
  // Имейлът се праща от doPost (за да върне статус), затова тригер към формуляра не е нужен.
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  Logger.log('FORM_ID=' + form.getId());
  Logger.log('EDIT=' + form.getEditUrl());
  Logger.log('Setup done');
}

function createForm_() {
  var form = FormApp.create('Запитване за оферта – novacom.bg');
  form.setDescription('Заявки от формата за оферта на novacom.bg (изпращат се автоматично от сайта).');
  form.setCollectEmail(false).setLimitOneResponsePerUser(false).setAllowResponseEdits(false).setAcceptingResponses(true);
  QUESTIONS.forEach(function (q) {
    var item = q[0] === 'Съобщение' ? form.addParagraphTextItem() : form.addTextItem();
    item.setTitle(q[0]).setRequired(q[1]);
  });
  return form;
}

// Уеб приложение: POST с JSON { name, company, phone, email, siteType, battery, kwp, location, message, lang, token, session, recaptcha }
// или { action: google | code_request | code_verify, … } за входа.
function doPost(e) {
  var out = { ok: false };
  var body = {};
  try {
    try { body = JSON.parse(e.postData && e.postData.contents || '{}'); } catch (err) { body = e.parameter || {}; }
    // анти-бот проверки преди всичко друго
    if (body.website) throw new Error('bot_honeypot');
    if (body.action) return json_(authAction_(body));
    var tokenErr = checkToken_(body.token);
    if (tokenErr) throw new Error('bot_' + tokenErr);
    var session = readSession_(body.session);
    // при вход с код квадратчето вече е проверено, преди да се изпрати кодът
    var capErr = session.via === 'code' ? null : checkRecaptcha_(body.recaptcha);
    if (capErr) throw new Error(capErr === 'recaptcha_error' || capErr === 'recaptcha_not_configured' ? capErr : 'bot_recaptcha');
    var a = {};
    Object.keys(FIELD_MAP).forEach(function (k) { a[FIELD_MAP[k]] = String(body[k] || '').trim().slice(0, 2000); });
    a['Имейл'] = session.email;
    a[VERIFIED] = session.via === 'google' ? ['Google', session.name, session.hd].filter(String).join(' · ') : 'код по имейл';
    if (!a['Име'] || !a['Телефон'] || !a['Имейл']) throw new Error('missing_required');
    if (/https?:\/\/\S+.*https?:\/\/\S+/i.test(a['Съобщение'] || '')) throw new Error('bot_links');
    var emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a['Имейл']);

    // 1) имейл (това е, което сайтът потвърждава)
    var sent = sendMail_(a, emailOk, String(body.lang || 'bg'));
    out.ok = true;
    out.emailedClient = sent.client;
    CacheService.getScriptCache().put('used_' + session.id, '1', 21600);

    // 2) архив във формуляра (ако падне, не проваляме отговора – имейлът вече е тръгнал)
    try { storeInForm_(a); out.stored = true; } catch (err2) { out.stored = false; out.storeError = String(err2); }
  } catch (err) {
    out.ok = false;
    out.error = String(err && err.message || err);
    // ботовете не заслужават имейл; истинските грешки – да
    if (!/^(bot|login|code)_/.test(out.error)) { try { MailApp.sendEmail(BCC, '[novacom.bg] Грешка при запитване от сайта', 'Грешка: ' + out.error + '\n\nДанни: ' + describe_(body)); } catch (ignore) {} }
  }
  return json_(out);
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
// Данните за имейла при грешка, без токени и сесия.
function describe_(body) {
  return Object.keys(FIELD_MAP).map(function (k) { return FIELD_MAP[k] + ': ' + (body[k] || ''); }).join('\n');
}

// Вход: връща { ok:true, session, email, name } или (за code_request) { ok:true }.
function authAction_(body) {
  if (body.action === 'google') return googleLogin_(body.credential);
  if (body.action === 'code_request') return requestCode_(body);
  if (body.action === 'code_verify') return verifyCode_(body);
  throw new Error('login_unknown_action');
}

function googleLogin_(credential) {
  var clientId = PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID');
  if (!clientId) throw new Error('google_not_configured');
  if (!credential) throw new Error('login_google_failed');
  // Google проверява подписа и срока; ние проверяваме за кого е издаден и дали имейлът е потвърден.
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo', { method: 'post', payload: { id_token: String(credential) }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('login_google_failed');
  var t = JSON.parse(res.getContentText());
  var issuerOk = t.iss === 'https://accounts.google.com' || t.iss === 'accounts.google.com';
  if (t.aud !== clientId || !issuerOk || !(Number(t.exp) * 1000 > Date.now())) throw new Error('login_google_failed');
  if (String(t.email_verified) !== 'true' || !t.email) throw new Error('login_google_unverified');
  return newSession_('google', String(t.email), String(t.name || ''), String(t.hd || ''));
}

function requestCode_(body) {
  var email = normEmail_(body.email);
  var capErr = checkRecaptcha_(body.recaptcha);
  if (capErr) throw new Error(capErr === 'recaptcha_error' || capErr === 'recaptcha_not_configured' ? capErr : 'bot_recaptcha');
  return locked_(function (cache) {
    if (cache.get('wait_' + email)) throw new Error('code_wait');
    var perEmail = Number(cache.get('hour_' + email) || 0);
    var total = Number(cache.get('codes_total') || 0);
    if (perEmail >= CODE_PER_HOUR || total >= CODE_PER_6H || MailApp.getRemainingDailyQuota() <= MAIL_RESERVE) throw new Error('code_limit');
    // 6 цифри от криптографски случаен източник (UUID + секрета), не от Math.random
    var hex = Utilities.computeHmacSha256Signature(Utilities.getUuid() + Utilities.getUuid(), secret_()).slice(0, 6);
    var n = hex.reduce(function (acc, b) { return acc * 256 + (b & 255); }, 0) % 1000000;
    var code = ('000000' + n).slice(-6);
    sendCode_(email, code, body.lang === 'en');
    cache.put('code_' + email, JSON.stringify({ mac: sign_('code:' + email + ':' + code), tries: 0, exp: Date.now() + CODE_TTL_S * 1000 }), CODE_TTL_S);
    cache.put('wait_' + email, '1', 60);
    cache.put('hour_' + email, String(perEmail + 1), 3600);
    cache.put('codes_total', String(total + 1), 21600);
    return { ok: true };
  });
}

function verifyCode_(body) {
  var email = normEmail_(body.email);
  return locked_(function (cache) {
    var c = JSON.parse(cache.get('code_' + email) || 'null');
    if (!c || Date.now() > c.exp) throw new Error('code_expired');
    if (c.tries >= CODE_MAX_TRIES) throw new Error('code_tries');
    if (sign_('code:' + email + ':' + String(body.code || '').replace(/\D/g, '')) !== c.mac) {
      c.tries++;
      cache.put('code_' + email, JSON.stringify(c), CODE_TTL_S);
      throw new Error(c.tries >= CODE_MAX_TRIES ? 'code_tries' : 'code_wrong');
    }
    cache.remove('code_' + email);
    return newSession_('code', email, '', '');
  });
}

function locked_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(CacheService.getScriptCache()); } finally { lock.releaseLock(); }
}
function normEmail_(v) {
  var email = String(v || '').trim().toLowerCase();
  if (email.length > 200 || !/^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email)) throw new Error('code_bad_email');
  return email;
}
function newSession_(via, email, name, hd) {
  var data = { id: Utilities.getUuid(), via: via, email: email, name: name, hd: hd, exp: Date.now() + SESSION_MS };
  var payload = Utilities.base64EncodeWebSafe(JSON.stringify(data), Utilities.Charset.UTF_8);
  return { ok: true, session: payload + '.' + sign_('session:' + payload), email: email, name: name, via: via };
}
// Сесията важи 2 часа и за едно успешно запитване.
function readSession_(s) {
  var parts = String(s || '').split('.');
  if (parts.length !== 2) throw new Error('login_required');
  if (sign_('session:' + parts[0]) !== parts[1]) throw new Error('login_required');
  var data = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8'));
  if (Date.now() > data.exp) throw new Error('login_expired');
  if (CacheService.getScriptCache().get('used_' + data.id)) throw new Error('login_used');
  return data;
}
function sendCode_(email, code, en) {
  var bgText = 'Вашият код за изпращане на запитване през novacom.bg. Важи 10 минути. Ако не сте го поискали, не е нужно да правите нищо.';
  var enText = 'Your code for sending a request via novacom.bg. It is valid for 10 minutes. If you did not ask for it, you can ignore this email.';
  var html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#0b2239;line-height:1.5"><p>' + (en ? enText : bgText) + '</p>'
    + '<p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:18px 0">' + code + '</p><p style="color:#667">' + (en ? bgText : enText) + '</p></div>';
  MailApp.sendEmail(email, (en ? 'Novacom: your code is ' : 'Novacom: вашият код е ') + code, code, { name: FROM_NAME, htmlBody: html, replyTo: REPLY_TO });
}

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action === 'token') {
    return json_({ ok: true, token: issueToken_() });
  }
  return json_({ ok: true, service: 'novacom.bg quote form' });
}

function secret_() {
  var p = PropertiesService.getScriptProperties();
  var s = p.getProperty('TOKEN_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('TOKEN_SECRET', s); }
  return s;
}
function sign_(payload) {
  var mac = Utilities.computeHmacSha256Signature(payload, secret_());
  return Utilities.base64EncodeWebSafe(mac).replace(/=+$/, '');
}
function issueToken_() {
  var payload = Date.now() + '.' + Utilities.getUuid().slice(0, 8);
  return payload + '.' + sign_(payload);
}
// Връща null ако е валиден, иначе причина.
function checkToken_(token) {
  if (!token || typeof token !== 'string') return 'no_token';
  var parts = token.split('.');
  if (parts.length !== 3) return 'bad_token';
  var payload = parts[0] + '.' + parts[1];
  if (sign_(payload) !== parts[2]) return 'bad_signature';
  var age = Date.now() - Number(parts[0]);
  if (!(age >= MIN_FILL_MS)) return 'too_fast';
  if (age > MAX_TOKEN_AGE_MS) return 'expired';
  return null;
}

function storeInForm_(a) {
  var form = FormApp.openById(PropertiesService.getScriptProperties().getProperty('FORM_ID'));
  var resp = form.createResponse();
  form.getItems().forEach(function (item) {
    var v = a[item.getTitle()];
    if (!v) return;
    var t = item.getType();
    if (t === FormApp.ItemType.TEXT) resp.withItemResponse(item.asTextItem().createResponse(v));
    else if (t === FormApp.ItemType.PARAGRAPH_TEXT) resp.withItemResponse(item.asParagraphTextItem().createResponse(v));
  });
  resp.submit();
}

function sendMail_(a, emailOk, lang) {
  var name = a['Име'] || '';
  var rows = [['Име', 'Name'], ['Фирма', 'Company'], ['Телефон', 'Phone'], ['Имейл', 'Email'], ['Тип обект', 'Site type'], ['Батерия', 'Battery'], ['Мощност (kWp)', 'Power (kWp)'], ['Населено място', 'Location'], ['Съобщение', 'Message'], [VERIFIED, 'Verified via']];
  var table = rows.map(function (r) {
    return '<tr><td style="padding:4px 12px 4px 0;color:#667;white-space:nowrap;vertical-align:top">' + r[0] + ' / ' + r[1] + '</td><td style="padding:4px 0"><b>' + esc_(a[r[0]] || '—') + '</b></td></tr>';
  }).join('');
  var greetBg = '<p>Здравейте' + (name ? ', ' + esc_(name) : '') + ',</p><p>Получихме запитването Ви през <a href="https://novacom.bg">novacom.bg</a>. Ще се свържем с Вас в рамките на 1 работен ден. При спешност: <a href="tel:+359887602323">088 760 2323</a>.</p>';
  var greetEn = '<p>Hello' + (name ? ', ' + esc_(name) : '') + ',</p><p>We received your enquiry via <a href="https://novacom.bg">novacom.bg</a> and will contact you within 1 business day. Urgent? Call <a href="tel:+359887602323">+359 88 760 2323</a>.</p>';
  var html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#0b2239;line-height:1.5">'
    + (lang === 'en' ? greetEn + '<p style="color:#667"><i>' + greetBg.replace(/<\/?p>/g, ' ') + '</i></p>' : greetBg + '<p style="color:#667"><i>' + greetEn.replace(/<\/?p>/g, ' ') + '</i></p>')
    + '<p style="margin-top:18px;font-weight:bold">Вашето запитване / Your enquiry</p><table style="border-collapse:collapse">' + table + '</table>'
    + '<p style="margin-top:24px;color:#667">Novacom Corp. · <a href="https://novacom.bg">novacom.bg</a> · support@novacom.bg · <a href="https://www.linkedin.com/company/novacomgroup/">LinkedIn</a></p></div>';
  var subject = (lang === 'en' ? 'Novacom: we received your enquiry / получихме запитването Ви' : 'Novacom: получихме запитването Ви / we received your enquiry') + (a['Населено място'] ? ' – ' + a['Населено място'] : '');
  if (emailOk) {
    MailApp.sendEmail(a['Имейл'], subject, '', { name: FROM_NAME, htmlBody: html, bcc: BCC, replyTo: REPLY_TO });
    return { client: true };
  }
  MailApp.sendEmail(BCC, '[novacom.bg] Запитване без валиден имейл: ' + name, '', { name: FROM_NAME, htmlBody: html });
  return { client: false };
}

function esc_(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
