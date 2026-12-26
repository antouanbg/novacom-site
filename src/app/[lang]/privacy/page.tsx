import type { Metadata } from "next";
import { contact } from "@/content/site";
import { seo } from "@/lib/seo";
import type { Lang } from "@/lib/i18n";
import { Section } from "@/components/ui";

type P = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const lang = (await params).lang as Lang;
  const bg = lang === "bg";
  return seo(lang, "privacy", bg ? "Поверителност" : "Privacy", bg ? "Какви лични данни получава Novacom през формуляра за оферта на novacom.bg, защо и какви са правата ви." : "What personal data Novacom receives through the quote form on novacom.bg, why, and what your rights are.");
}

// Required by Google for the sign-in on the quote form; describes only what the site and the script really do.
const TEXT: Record<Lang, { title: string; intro: string; blocks: { h: string; items: string[] }[]; updated: string }> = {
  bg: {
    title: "Поверителност",
    intro: "Тук пише какви лични данни получава Novacom през novacom.bg, за какво ги използваме и как да поискате да ги изтрием.",
    blocks: [
      {
        h: "Какви данни получаваме",
        items: [
          "От формуляра за оферта: име, телефон, имейл и каквото решите да добавите – фирма, тип обект, желана мощност, населено място и съобщение.",
          "При „Вход с Google“: името и имейла от профила ви, а при фирмен профил – и домейна на фирмата. Не получаваме паролата ви и нямаме достъп до пощата, файловете или контактите ви.",
          "При вход с код: имейла, на който изпращаме 6-цифрения код.",
        ],
      },
      {
        h: "За какво ги използваме",
        items: [
          "За да отговорим на запитването ви и да подготвим оферта.",
          "За да сме сигурни, че имейлът е ваш, и да спираме автоматични запитвания.",
          "Не ги продаваме и не ги използваме за реклама.",
        ],
      },
      {
        h: "Къде се пазят и кой ги обработва",
        items: [
          "Запитванията се пазят във фирмения ни акаунт в Google (поща и Google Forms). Достъп има само екипът ни.",
          "Google обработва и входа, и проверката „Не съм робот“ (reCAPTCHA). Сайтът се хоства в GitHub, който вижда IP адреса при зареждане на страниците.",
          "Пазим запитването, докато работим по него и по отношенията ни с вас, или докато поискате да го изтрием, освен ако закон изисква друго.",
        ],
      },
      {
        h: "Бисквитки",
        items: [
          "Не използваме бисквитки за статистика или реклама. Браузърът ви помни само избрания език.",
          "На страницата с формуляра Google може да постави свои бисквитки за входа и за проверката „Не съм робот“.",
        ],
      },
      {
        h: "Вашите права",
        items: [
          "Можете да поискате копие, поправка или изтриване на данните си, както и да възразите срещу използването им. Пишете ни на адреса по-долу.",
          "Можете да спрете връзката с Google профила си от настройките на самия профил.",
          "Ако смятате, че нарушаваме правата ви, можете да се обърнете към Комисията за защита на личните данни (cpdp.bg).",
        ],
      },
    ],
    updated: "Последна промяна: 26.12.2026 г.",
  },
  en: {
    title: "Privacy",
    intro: "This page explains what personal data Novacom receives through novacom.bg, what we use it for and how to ask us to delete it.",
    blocks: [
      {
        h: "What we receive",
        items: [
          "From the quote form: name, phone, email and whatever you choose to add – company, site type, desired power, location and message.",
          "With “Sign in with Google”: the name and email of your account and, for a company account, the company domain. We do not receive your password and have no access to your mail, files or contacts.",
          "With an email code: the address we send the 6-digit code to.",
        ],
      },
      {
        h: "What we use it for",
        items: [
          "To answer your request and prepare a quote.",
          "To make sure the email is yours and to stop automated requests.",
          "We do not sell it or use it for advertising.",
        ],
      },
      {
        h: "Where it is kept and who processes it",
        items: [
          "Requests are kept in our company Google account (mail and Google Forms). Only our team has access.",
          "Google also processes the sign-in and the “I'm not a robot” check (reCAPTCHA). The site is hosted on GitHub, which sees your IP address when pages load.",
          "We keep a request while we work on it and on our relationship with you, or until you ask us to delete it, unless the law requires otherwise.",
        ],
      },
      {
        h: "Cookies",
        items: [
          "We do not use cookies for statistics or advertising. Your browser only remembers the language you chose.",
          "On the page with the form, Google may set its own cookies for the sign-in and the “I'm not a robot” check.",
        ],
      },
      {
        h: "Your rights",
        items: [
          "You can ask for a copy, correction or deletion of your data, and you can object to its use. Write to the address below.",
          "You can remove the connection to your Google account from the settings of that account.",
          "If you believe we are violating your rights, you can contact the Bulgarian Commission for Personal Data Protection (cpdp.bg).",
        ],
      },
    ],
    updated: "Last updated: 26 December 2026",
  },
};

export default async function PrivacyPage({ params }: P) {
  const lang = (await params).lang as Lang;
  const t = TEXT[lang];
  return (
    <Section>
      <div className="max-w-3xl">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="mt-5 text-lg text-muted">{t.intro}</p>
        {t.blocks.map((b) => (
          <div key={b.h} className="mt-10">
            <h2 className="text-xl font-extrabold">{b.h}</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-muted">
              {b.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </div>
        ))}
        <p className="mt-10 font-bold">
          Novacom Corp. · <a href={`mailto:${contact.email}`} className="text-brand hover:underline">{contact.email}</a> · <a href={contact.phoneHref} className="text-brand hover:underline">{contact.phone}</a>
        </p>
        <p className="mt-3 text-sm text-muted">{t.updated}</p>
      </div>
    </Section>
  );
}
