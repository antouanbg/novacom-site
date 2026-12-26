"use client";

import { GOOGLE_CLIENT_ID, QUOTE_ENDPOINT, RECAPTCHA_SITE_KEY } from "@/content/forms";
import { ui } from "@/content/site";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { href, type Lang } from "@/lib/i18n";
import Captcha from "./Captcha";

export type Session = { session: string; email: string; name: string; via: "google" | "code" };
type Reply = Partial<Session> & { ok: boolean; error?: string };

declare global {
  interface Window {
    google?: { accounts: { id: { initialize: (o: Record<string, unknown>) => void; renderButton: (el: HTMLElement, o: Record<string, unknown>) => void } } };
  }
}

async function auth(body: Record<string, string>): Promise<Reply> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(QUOTE_ENDPOINT, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "text/plain;charset=utf-8" }, redirect: "follow", signal: ctrl.signal });
    return (await res.json()) as Reply;
  } catch {
    return { ok: false, error: "network" };
  } finally {
    clearTimeout(t);
  }
}

// Sign-in step of the quote form: Google first, a 6-digit email code for everyone else. Both end in a
// signed session from the endpoint, which it requires with the request.
export default function QuoteLogin({ lang, session, onSession }: { lang: Lang; session: Session | null; onSession: (s: Session | null) => void }) {
  const bg = lang === "bg";
  const [step, setStep] = useState<"choose" | "email" | "code">("choose");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const googleBox = useRef<HTMLDivElement>(null);
  const onSessionRef = useRef(onSession);
  useEffect(() => { onSessionRef.current = onSession; });

  const accept = (r: Reply) => {
    if (r.ok && r.session && r.email && r.via) {
      setStep("choose");
      setCode("");
      onSessionRef.current({ session: r.session, email: r.email, name: r.name ?? "", via: r.via });
    } else setError(r.error ?? "network");
  };

  useEffect(() => {
    if (session) return;
    const init = () => {
      if (!window.google?.accounts || !googleBox.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }: { credential: string }) => {
          setError("");
          setBusy(true);
          accept(await auth({ action: "google", credential }));
          setBusy(false);
        },
      });
      window.google.accounts.id.renderButton(googleBox.current, { theme: "filled_blue", size: "large", text: "signin_with", shape: "rectangular", locale: lang, width: Math.min(240, googleBox.current.clientWidth) });
    };
    if (window.google?.accounts) {
      init();
      return;
    }
    const src = "https://accounts.google.com/gsi/client";
    let sc = document.querySelector<HTMLScriptElement>(`script[src^="${src}"]`);
    if (!sc) {
      sc = document.createElement("script");
      sc.src = `${src}?hl=${lang}`;
      sc.async = true;
      document.head.appendChild(sc);
    }
    sc.addEventListener("load", init);
    return () => sc.removeEventListener("load", init);
  }, [lang, session]);

  const requestCode = async () => {
    if (busy) return;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("code_bad_email");
    if (RECAPTCHA_SITE_KEY && !captcha) return setError("captcha_missing");
    setError("");
    setBusy(true);
    const r = await auth({ action: "code_request", email: email.trim(), lang, recaptcha: captcha });
    setBusy(false);
    setCaptcha("");
    setCaptchaKey((k) => k + 1);
    if (r.ok) setStep("code");
    else setError(r.error ?? "network");
  };
  const verifyCode = async () => {
    if (busy) return;
    if (code.replace(/\D/g, "").length !== 6) return setError("code_wrong");
    setError("");
    setBusy(true);
    accept(await auth({ action: "code_verify", email: email.trim(), code }));
    setBusy(false);
  };
  // Enter must confirm this step, not submit the whole request.
  const onEnter = (fn: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === "Enter") { e.preventDefault(); fn(); }
  };

  const errors: Record<string, string> = bg
    ? {
        code_bad_email: "Проверете имейл адреса.",
        captcha_missing: "Моля, потвърдете, че не сте робот.",
        bot_recaptcha: "Проверката „Не съм робот“ не мина. Отметнете квадратчето отново.",
        code_wait: "Току-що изпратихме код на този адрес. Изчакайте една минута и опитайте пак.",
        code_limit: "Изпратени са твърде много кодове. Опитайте по-късно или ни се обадете.",
        code_wrong: "Кодът не е верен. Въведете 6-те цифри от имейла.",
        code_expired: "Кодът вече не важи. Поискайте нов.",
        code_tries: "Твърде много грешни опити. Поискайте нов код.",
        login_google_unverified: "Имейлът на този Google профил не е потвърден. Използвайте код по имейл.",
      }
    : {
        code_bad_email: "Please check the email address.",
        captcha_missing: "Please confirm you are not a robot.",
        bot_recaptcha: "The “I'm not a robot” check failed. Tick the box again.",
        code_wait: "We have just sent a code to this address. Wait a minute and try again.",
        code_limit: "Too many codes have been sent. Try again later or call us.",
        code_wrong: "The code is not correct. Enter the 6 digits from the email.",
        code_expired: "The code is no longer valid. Request a new one.",
        code_tries: "Too many wrong attempts. Request a new code.",
        login_google_unverified: "The email of this Google account is not verified. Use an email code instead.",
      };
  const errorText = error && (errors[error] ?? (bg ? "Входът не успя. Опитайте отново." : "Sign-in failed. Please try again."));

  const box = "min-w-0 rounded-2xl border border-line bg-white p-5 sm:col-span-2";
  const field = "w-full rounded-xl border border-line bg-white px-4 py-3 text-base outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15";
  const button = "rounded-xl bg-ink px-6 py-3 font-bold text-white transition hover:bg-ink-2 disabled:cursor-wait disabled:opacity-70";
  const link = "text-left text-sm font-bold text-brand underline underline-offset-4";

  if (session) {
    return (
      <div className={`${box} flex flex-wrap items-center justify-between gap-3`} role="status">
        <p className="min-w-0 [overflow-wrap:anywhere]">
          <span aria-hidden>✅ </span>
          {bg ? "Потвърден имейл: " : "Verified email: "}
          <b>{session.email}</b> {session.via === "google" && "(Google)"}
        </p>
        <button type="button" className={link} onClick={() => onSession(null)}>{bg ? "Смяна" : "Change"}</button>
      </div>
    );
  }

  return (
    <div className={box} id="quote-login">
      <p className="font-extrabold">{bg ? "Първо потвърдете кой сте" : "First, confirm who you are"}</p>
      <p className="mt-1 text-sm text-muted">
        {bg
          ? "От Google получаваме само името и имейла ви. Използваме ги, за да отговорим на запитването."
          : "From Google we receive only your name and email. We use them to answer your request."}{" "}
        <Link href={href(lang, "privacy")} className="underline">{ui.privacy[lang]}</Link>
      </p>
      <div ref={googleBox} className="mt-4 min-h-[44px]" />
      {step === "choose" && (
        <button type="button" className={`${link} mt-4`} onClick={() => { setError(""); setStep("email"); }}>
          {bg ? "Нямам Google профил" : "I don't have a Google account"}
        </button>
      )}
      {step === "email" && (
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-5">
          <label className="grid min-w-0 gap-2 text-sm font-bold">
            {bg ? "Имейл, на който да изпратим код" : "Email to send a code to"}
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={onEnter(requestCode)} className={field} autoComplete="email" />
          </label>
          {RECAPTCHA_SITE_KEY && <Captcha key={captchaKey} lang={lang} onToken={setCaptcha} />}
          <div>
            <button type="button" onClick={requestCode} disabled={busy} className={button}>{bg ? "Изпрати код" : "Send code"}</button>
          </div>
        </div>
      )}
      {step === "code" && (
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-5">
          <label className="grid min-w-0 gap-2 text-sm font-bold">
            <span className="min-w-0 [overflow-wrap:anywhere]">{bg ? `Код от имейла, изпратен до ${email.trim()}` : `Code from the email sent to ${email.trim()}`}</span>
            <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={onEnter(verifyCode)} inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="000000" className={field} />
          </label>
          <p className="text-sm text-muted">{bg ? "Кодът важи 10 минути. Проверете и папката за спам." : "The code is valid for 10 minutes. Check your spam folder too."}</p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={verifyCode} disabled={busy} className={button}>{bg ? "Потвърди" : "Confirm"}</button>
            <button type="button" className={link} onClick={() => { setError(""); setCode(""); setStep("email"); }}>{bg ? "Нов код или друг имейл" : "New code or another email"}</button>
          </div>
        </div>
      )}
      <div aria-live="polite">
        {busy && <p className="mt-3 text-sm text-muted">{bg ? "Момент…" : "One moment…"}</p>}
        {errorText && <p className="mt-3 text-sm font-semibold text-[#b42318]">{errorText}</p>}
      </div>
    </div>
  );
}
