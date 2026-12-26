"use client";

import { contact } from "@/content/site";
import { QUOTE_ENDPOINT, RECAPTCHA_SITE_KEY } from "@/content/forms";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import Captcha from "./Captcha";
import QuoteLogin, { type Session } from "./QuoteLogin";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "ok"; emailedClient: boolean }
  | { kind: "error"; detail?: string };

type Values = { name: string; company: string; phone: string; email: string; siteType: string; battery: string; kwp: string; location: string; message: string };

// Sends the request to the Apps Script endpoint, which emails the client and answers ok/false.
// Anti-bot: the endpoint issues a signed token when the form loads; it must come back with the
// submission, not earlier than a few seconds later. Bots posting straight to the endpoint have none.
async function fetchToken(): Promise<string> {
  const res = await fetch(`${QUOTE_ENDPOINT}?action=token`, { redirect: "follow" });
  const data = (await res.json()) as { token?: string };
  return data.token ?? "";
}

async function sendToEndpoint(values: Values, lang: Lang, token: string, website: string, recaptcha: string, session: string): Promise<{ ok: boolean; emailedClient?: boolean; error?: string }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    // text/plain keeps the request "simple" (no CORS preflight); Apps Script answers with Access-Control-Allow-Origin: *.
    const res = await fetch(QUOTE_ENDPOINT, { method: "POST", body: JSON.stringify({ ...values, lang, token, website, recaptcha, session }), headers: { "Content-Type": "text/plain;charset=utf-8" }, redirect: "follow", signal: ctrl.signal });
    const data = (await res.json()) as { ok: boolean; emailedClient?: boolean; error?: string };
    return data;
  } finally {
    clearTimeout(t);
  }
}

export default function QuoteForm({ lang }: { lang: Lang }) {
  const bg = lang === "bg";
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const tokenRef = useRef<string>("");
  // The endpoint accepts a request only with a session from QuoteLogin. With an email code the reCAPTCHA
  // was already ticked before the code was sent, so it is shown here only for Google sign-in.
  const [session, setSession] = useState<Session | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const needsCaptcha = !!RECAPTCHA_SITE_KEY && session?.via === "google";
  const [captcha, setCaptcha] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const captchaBox = useRef<HTMLDivElement>(null);
  const [captchaMissing, setCaptchaMissing] = useState(false);
  useEffect(() => {
    let alive = true;
    fetchToken().then((tk) => { if (alive) tokenRef.current = tk; }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const types = bg
    ? ["Индустрия / производство", "Търговски обект / склад", "Земеделие", "Енергийна общност", "Домакинство"]
    : ["Industry / manufacturing", "Commercial / warehouse", "Agriculture", "Energy community", "Home"];
  const storage = bg
    ? ["Не знам, посъветвайте ме", "Без батерия", "До 50 kWh", "50–261 kWh", "Над 261 kWh"]
    : ["Not sure, please advise", "No battery", "Up to 50 kWh", "50–261 kWh", "Over 261 kWh"];

  const field = "w-full rounded-xl border border-line bg-white px-4 py-3 text-base outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15";
  const label = "grid gap-2 text-sm font-bold";
  const sending = status.kind === "sending";

  const mailtoHref = (values: Values) => {
    const labels: Record<string, string> = bg
      ? { name: "Име", company: "Фирма", phone: "Телефон", email: "Имейл", siteType: "Тип обект", battery: "Батерия", kwp: "kWp", location: "Населено място", message: "Съобщение" }
      : { name: "Name", company: "Company", phone: "Phone", email: "Email", siteType: "Site type", battery: "Battery", kwp: "kWp", location: "Location", message: "Message" };
    const text = Object.entries(values).map(([k, v]) => `${labels[k]}: ${v}`).join("\n");
    const subject = bg ? "Запитване за оферта (novacom.bg)" : "Quote request (novacom.bg)";
    return `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  };
  const [lastValues, setLastValues] = useState<Values | null>(null);
  // Once sent, the confirmation replaces the form; the page gets shorter, so bring it into view.
  const sentBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status.kind === "ok") sentBox.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [status.kind]);

  if (status.kind === "ok") {
    return (
      <div ref={sentBox} id="quote" className="scroll-mt-28 rounded-3xl bg-leaf-light p-6 text-ink sm:p-8" role="status">
        <h2 className="text-2xl font-extrabold">
          <span aria-hidden>✅ </span>
          {bg ? "Запитването е изпратено" : "Your request has been sent"}
        </h2>
        <p className="mt-4 text-lg">
          {status.emailedClient
            ? bg ? "Изпратихме ви потвърждение по имейл с копие на данните. Ще се свържем с вас до един работен ден." : "We emailed you a confirmation with a copy of your details. We will get back to you within one business day."
            : bg ? "Имейл адресът изглежда невалиден, затова потвърждение не е изпратено, но запитването е при нас. Ще се свържем по телефона." : "The email address looks invalid, so no confirmation was sent, but we have your request and will call you."}
        </p>
        <button type="button" onClick={() => setStatus({ kind: "idle" })} className="mt-6 text-sm font-bold text-brand underline underline-offset-4">
          {bg ? "Ново запитване" : "New request"}
        </button>
      </div>
    );
  }

  return (
    <form
      id="quote"
      className="relative grid scroll-mt-28 gap-5 rounded-3xl bg-mist p-6 sm:grid-cols-2 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        if (sending || !session) return;
        const form = e.currentTarget;
        const fd = new FormData(form);
        const get = (n: string) => String(fd.get(n) ?? "").trim();
        const values: Values = {
          name: get("name"), company: get("company"), phone: get("phone"), email: session.email,
          siteType: get("siteType"), battery: get("battery"), kwp: get("kwp"), location: get("location"), message: get("message"),
        };
        setLastValues(values);
        if (needsCaptcha && !captcha) {
          setCaptchaMissing(true);
          captchaBox.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        setStatus({ kind: "sending" });

        try {
          if (!tokenRef.current) {
            try { tokenRef.current = await fetchToken(); } catch { /* handled below */ }
          }
          let r = await sendToEndpoint(values, lang, tokenRef.current, get("website"), captcha, session.session);
          if (!r.ok && r.error === "bot_too_fast") {
            // A real person who was very quick: wait a moment and retry once.
            await new Promise((res) => setTimeout(res, 4500));
            r = await sendToEndpoint(values, lang, tokenRef.current, get("website"), captcha, session.session);
          }
          if (r.ok) {
            setStatus({ kind: "ok", emailedClient: r.emailedClient !== false });
            setSession(null); // one session, one request
          } else {
            setStatus({ kind: "error", detail: r.error });
            if (r.error?.startsWith("login_")) setSession(null);
          }
        } catch {
          setStatus({ kind: "error" });
        }
        setCaptcha("");
        setCaptchaKey((k) => k + 1);
      }}
    >
      {status.kind === "error" && (
        <div className="rounded-2xl bg-[#fde2e2] p-5 font-semibold text-ink sm:col-span-2" role="alert" aria-live="assertive">
          <p>
            <span aria-hidden>❌ </span>
            {bg ? "Изпращането е неуспешно" : "Sending failed"}
            {status.detail === "missing_required"
              ? (bg ? ": липсват задължителни полета (име, телефон, имейл)." : ": required fields are missing (name, phone, email).")
              : status.detail === "bot_recaptcha"
                ? (bg ? ": проверката „Не съм робот“ не мина. Отметнете квадратчето отново и опитайте пак." : ": the “I'm not a robot” check failed. Tick the box again and retry.")
                : status.detail === "login_used"
                ? (bg ? ": това запитване вече е изпратено. За ново влезте отново." : ": this request has already been sent. Sign in again to send a new one.")
                : status.detail?.startsWith("login_")
                ? (bg ? ": входът е изтекъл. Влезте отново; попълненото е запазено." : ": your sign-in has expired. Sign in again; what you filled in is kept.")
                : status.detail?.startsWith("bot_")
                ? (bg ? ": заявката не мина проверката за автоматично изпращане. Презаредете страницата и опитайте отново." : ": the request failed the automated-submission check. Reload the page and try again.")
                : "."}{" "}
            {bg ? "Опитайте отново или ни пишете директно:" : "Please try again or contact us directly:"}
          </p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <a href={contact.phoneHref} className="underline">{contact.phone}</a>
            <a href={lastValues ? mailtoHref(lastValues) : `mailto:${contact.email}`} className="underline">{bg ? "Изпрати по имейл" : "Send by email"} ({contact.email})</a>
          </p>
        </div>
      )}
      <h2 className="text-2xl font-extrabold sm:col-span-2">{bg ? "Вашето запитване" : "Your request"}</h2>
      {/* Honeypot: hidden from people (and from screen readers), filled only by bots; the endpoint rejects any submission where it is set. */}
      <div className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <QuoteLogin
        lang={lang}
        session={session}
        onSession={(s) => {
          setSession(s);
          setCaptcha("");
          if (s) setStatus({ kind: "idle" }); // signed in again: drop the message about the expired sign-in
          if (s?.name && nameInput.current && !nameInput.current.value) nameInput.current.value = s.name;
        }}
      />
      <label className={label}>
        {bg ? "Име и фамилия" : "Full name"} *
        <input ref={nameInput} name="name" required className={field} autoComplete="name" />
      </label>
      <label className={label}>
        {bg ? "Фирма" : "Company"}
        <input name="company" className={field} autoComplete="organization" />
      </label>
      <label className={label}>
        {bg ? "Телефон" : "Phone"} *
        <input name="phone" type="tel" required className={field} autoComplete="tel" />
      </label>
      <label className={label}>
        {bg ? "Имейл" : "Email"} *
        <input type="email" readOnly value={session?.email ?? ""} placeholder={bg ? "Попълва се след входа" : "Filled in after you sign in"} className={`${field} bg-mist`} />
      </label>
      <label className={label}>
        {bg ? "Тип обект" : "Site type"}
        <select name="siteType" className={field}>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className={label}>
        {bg ? "Съхранение (батерия)" : "Storage (battery)"}
        <select name="battery" className={field}>
          {storage.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className={label}>
        {bg ? "Желана мощност на ФЕЦ (kWp)" : "Desired PV power (kWp)"}
        <input name="kwp" inputMode="decimal" placeholder={bg ? "напр. 150" : "e.g. 150"} className={field} />
      </label>
      <label className={label}>
        {bg ? "Населено място" : "Location"}
        <input name="location" className={field} />
      </label>
      <label className={`${label} sm:col-span-2`}>
        {bg ? "Съобщение" : "Message"}
        <textarea
          name="message"
          rows={4}
          placeholder={bg ? "Месечна консумация, вид покрив или терен, съществуваща централа…" : "Monthly consumption, roof or land type, existing plant…"}
          className={field}
        />
      </label>
      {needsCaptcha && (
        <div ref={captchaBox} className="sm:col-span-2">
          <Captcha key={captchaKey} lang={lang} onToken={(t) => { setCaptcha(t); setCaptchaMissing(false); }} />
          {captchaMissing && (
            <p className="mt-2 text-sm font-semibold text-[#b42318]" role="alert">{bg ? "Моля, потвърдете, че не сте робот." : "Please confirm you are not a robot."}</p>
          )}
        </div>
      )}
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          {!session
            ? bg ? "Влезте с Google или с код по имейл, за да изпратите запитването." : "Sign in with Google or an email code to send your request."
            : bg ? "Запитването отива директно при нашия екип; ще получите потвърждение по имейл." : "Your request goes straight to our team; you will receive an email confirmation."}
        </p>
        <button
          type="submit"
          disabled={sending || !session}
          aria-busy={sending}
          className="rounded-xl bg-ink px-7 py-3.5 font-bold text-white transition hover:bg-ink-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending ? (bg ? "Изпращане…" : "Sending…") : <>{bg ? "Изпрати запитване" : "Send request"} →</>}
        </button>
      </div>
    </form>
  );
}
