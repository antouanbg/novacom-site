"use client";

import { RECAPTCHA_SITE_KEY } from "@/content/forms";
import { useEffect, useRef } from "react";
import type { Lang } from "@/lib/i18n";

declare global {
  interface Window {
    grecaptcha?: { render?: (el: HTMLElement, opts: Record<string, unknown>) => number };
    __onRecaptchaLoad?: () => void;
  }
}

// reCAPTCHA v2 checkbox, loaded on demand. A token works once: change `key` to get a fresh widget.
export default function Captcha({ lang, onToken }: { lang: Lang; onToken: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  useEffect(() => { onTokenRef.current = onToken; });
  useEffect(() => {
    let rendered = false;
    const render = () => {
      if (rendered || !box.current || !window.grecaptcha?.render) return;
      rendered = true;
      // Rendered into a child: reCAPTCHA refuses to render twice into the same element.
      const el = document.createElement("div");
      box.current.replaceChildren(el);
      window.grecaptcha.render(el, {
        sitekey: RECAPTCHA_SITE_KEY,
        hl: lang,
        // The normal widget is a fixed 304px wide and would stick out on phones.
        size: box.current.clientWidth < 304 ? "compact" : "normal",
        callback: (t: string) => onTokenRef.current(t),
        "expired-callback": () => onTokenRef.current(""),
      });
    };
    if (window.grecaptcha?.render) {
      render();
      return;
    }
    window.__onRecaptchaLoad = render;
    if (!document.querySelector('script[src*="recaptcha/api.js"]')) {
      const sc = document.createElement("script");
      sc.src = `https://www.google.com/recaptcha/api.js?onload=__onRecaptchaLoad&render=explicit&hl=${lang}`;
      sc.async = true;
      sc.defer = true;
      document.head.appendChild(sc);
    }
  }, [lang]);
  return <div ref={box} className="min-h-[78px]" />;
}
