import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { Eyebrow, H2, Photo, Reveal, Section } from "@/components/ui";

// Facts: Amfisol BV technical data sheet (17 Dec 2026), logistics sheet (29 Oct 2026) and building
// instructions. The drawings are our own, made from the dimensions in those documents.
const SITE = "https://www.amfisol.eu";
const pdf = (id: string) => `${SITE}/_files/ugd/076056_${id}.pdf`;

const specs = {
  bg: [
    ["Материал", "Полипропилен със стъклени влакна, черен"],
    ["Панели", "С рамка, 1134 mm × 2000–2382 mm, дебелина 25, 30 или 35 mm"],
    ["Баласт", "Бетонни плочи 300 × 300 × 45 mm"],
    ["Свързване", "От 3 до 30 секции в редица; успоредно от 3 нагоре, без ограничение"],
    ["Кабели", "5 щипки, за кабели до 10 mm²"],
    ["Сняг", "До 1669 Pa"],
    ["Вятър", "Изпитана в аеродинамичен тунел, сертификат от PEUTZ"],
    ["Якост", "Сертификат от INDURIUM Engineering"],
  ],
  en: [
    ["Material", "Glass-fibre-reinforced polypropylene, black"],
    ["Panels", "Framed, 1134 mm × 2000–2382 mm, 25, 30 or 35 mm thick"],
    ["Ballast", "Concrete tiles 300 × 300 × 45 mm"],
    ["Layout", "3 to 30 sections in series; 3 or more in parallel, no maximum"],
    ["Cables", "5 clips, for cables up to 10 mm²"],
    ["Snow", "Up to 1669 Pa"],
    ["Wind", "Wind-tunnel tested, certified by PEUTZ"],
    ["Strength", "Certified by INDURIUM Engineering"],
  ],
};

const parts = [
  { bg: "Лява ферма", en: "Left bridge", art: "100201", size: "1256 × 430 × 50 mm", kg: ["2,51", "2.51"], n: 2 },
  { bg: "Дясна ферма", en: "Right bridge", art: "100101", size: "1256 × 430 × 50 mm", kg: ["2,50", "2.50"], n: 2 },
  { bg: "Профил", en: "Profile", art: "100301", size: "1275 × 75 × 50 mm", kg: ["1,18", "1.18"], n: 3 },
  { bg: "Щифт за ферма", en: "Bridge plug", art: "100401", size: "360 × 35 × 17 mm", kg: ["0,04", "0.04"], n: 2 },
  { bg: "Щифт за профил", en: "Profile plug", art: "100501", size: "185 × 35 × 17 mm", kg: ["0,02", "0.02"], n: 4 },
  { bg: "Носач за баласт", en: "Ballast carrier", art: "100601", size: "330 × 156 × 50 mm", kg: ["0,24", "0.24"] },
  { bg: "Скоба за панел 25 / 30 / 35 mm", en: "Panel clamp 25 / 30 / 35 mm", art: "100701 / 100801 / 100901", size: "75 × 45 × 60 mm", kg: ["0,03", "0.03"] },
];

const steps = {
  bg: [
    "Лявата и дясната ферма се съединяват с щифт в средата.",
    "Две ферми се свързват с три профила. Така се получава една секция.",
    "Секциите се свързват в редица с по два профила, а успоредно – с щифтове.",
    "Върху носачите в двата края се подреждат бетонните плочи по баластния план.",
    "Панелите се поставят отгоре, кабелите влизат в щипките, а скобите заключват дългата страна.",
  ],
  en: [
    "The left and right bridges are joined with a plug in the middle.",
    "Two bridges are connected with three profiles. That makes one section.",
    "Sections are joined in series with two profiles each, and in parallel with plugs.",
    "Concrete tiles are stacked on the carriers at both ends, following the ballast plan.",
    "Panels go on top, cables go into the clips, and clamps lock the long side.",
  ],
};

const docs = [
  { bg: "Технически лист", en: "Technical data sheet", url: pdf("b1b2638bf8d749f0859a21582019b392") },
  { bg: "Инструкция за монтаж с чертежи", en: "Building instructions with drawings", url: pdf("05827757e87846978b80940333dec72b") },
  { bg: "Указания за проектиране", en: "Design instructions", url: pdf("d03800bb4e2f4f4d9a0ced782c36d979") },
  { bg: "Части, размери и тегла", en: "Parts, sizes and weights", url: pdf("61d41dc7ecab499a9f33dbc4b12bc7fe") },
  { bg: "Брошура", en: "Flyer", url: pdf("cad2beb0fdc44fa8ab27c3aec01219e1") },
  { bg: "Гаранционни условия", en: "Warranty terms", url: pdf("f7e841d2c6754f38ab765b22c33c2d89") },
  { bg: "Сертификат PEUTZ: вятър", en: "PEUTZ certificate: wind", url: pdf("252668c4f72f4a7c9dc868f15a525253") },
  { bg: "Сертификат INDURIUM: якост", en: "INDURIUM certificate: strength", url: pdf("3c594f5a77004d6fb1c620d9ba77c9f2") },
  { bg: "CE декларация", en: "CE declaration", url: pdf("7bcfc84fbc4b49a3862dd692b3b2bcdd") },
  { bg: "Заземяване: анализ на риска", en: "Earthing: risk analysis", url: pdf("d8203758e4424dabbbe4c3071e391cc6") },
  { bg: "Калкулатор на производителя", en: "Manufacturer's calculation tool", url: `${SITE}/calculation-tool` },
  { bg: "Всички документи", en: "All documents", url: `${SITE}/downloads` },
];

function Drawing({ src, alt, children }: { src: string; alt: string; children: ReactNode }) {
  return (
    <figure className="h-full overflow-hidden rounded-3xl border border-line bg-white">
      <div className="aspect-[16/10]"><Photo id={src} alt={alt} /></div>
      <figcaption className="px-5 py-4 text-muted">{children}</figcaption>
    </figure>
  );
}

export function AmfisolSideView({ lang }: { lang: Lang }) {
  const bg = lang === "bg";
  return (
    <Drawing
      src="/images/mounting/amfisol-scheme.svg"
      alt={bg ? "Чертеж на секция Amfisol отстрани: ширина 2430 mm, височина 665 mm, наклон 13°" : "Side drawing of an Amfisol section: 2430 mm wide, 665 mm high, 13° tilt"}
    >
      {bg ? "Поглед отстрани: ширина 2430 mm, височина 665 mm, наклон 13°. Бетонните плочи стоят в двата края." : "Side view: 2430 mm wide, 665 mm high, 13° tilt. The concrete tiles sit at both ends."}
    </Drawing>
  );
}

export function AmfisolFieldView({ lang }: { lang: Lang }) {
  const bg = lang === "bg";
  return (
    <Drawing
      src="/images/mounting/amfisol-field.svg"
      alt={bg ? "Чертеж на поле от 3 × 3 секции Amfisol с 18 панела, изток–запад" : "Drawing of a 3 × 3 section Amfisol field with 18 panels, east–west"}
    >
      {bg ? "Най-малкото поле: 3 × 3 секции с 18 панела, наредени изток–запад." : "The smallest field: 3 × 3 sections with 18 panels, laid east–west."}
    </Drawing>
  );
}

export function AmfisolSpecs({ lang }: { lang: Lang }) {
  const bg = lang === "bg";
  return (
    <div className="rounded-3xl bg-ink p-6 text-white sm:p-7">
      <h3 className="text-[clamp(1.05rem,6vw,1.5rem)] font-extrabold leading-tight">{bg ? "Технически данни" : "Technical data"}</h3>
      <dl className="mt-4 divide-y divide-white/10">
        {specs[lang].map(([k, v]) => (
          <div key={k} className="py-2.5 sm:grid sm:grid-cols-[7rem_1fr] sm:gap-4">
            <dt className="font-bold text-[#b5d86a]">{k}</dt>
            <dd className="text-white/85">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-white/60">{bg ? "По техническия лист на производителя от 17.12.2026 г." : "From the manufacturer's data sheet of 17 December 2026."}</p>
      <a href={`${SITE}/`} target="_blank" rel="noopener" className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 font-bold text-ink hover:bg-sky">
        amfisol.eu ↗
      </a>
    </div>
  );
}

// `intro`: also show the description, side view and data table (on the "Mounting systems" page).
export default function AmfisolDetails({ lang, intro }: { lang: Lang; intro?: { text: string; features: string[] } }) {
  const bg = lang === "bg";
  const i = bg ? 0 : 1;
  return (
    <Section id="amfisol" className="scroll-mt-20 bg-mist">
      <Reveal>
        <Eyebrow>Amfisol</Eyebrow>
        <H2>{intro ? (bg ? "Полимерна конструкция за терен" : "Polymer ground-mount structure") : bg ? "Чертежи, части и монтаж" : "Drawings, parts and assembly"}</H2>
        {intro && <p className="mt-5 max-w-4xl text-lg text-muted">{intro.text}</p>}
      </Reveal>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {intro ? <AmfisolSideView lang={lang} /> : <AmfisolFieldView lang={lang} />}
        <Drawing
          src="/images/mounting/amfisol-section.svg"
          alt={bg ? "Чертеж на една секция Amfisol без панели, с номерирани части" : "Drawing of one Amfisol section without panels, with numbered parts"}
        >
          {bg ? "Една секция без панелите: 1 – ферма, 2 – профил, 3 – щифт, 4 – бетонни плочи върху носачи." : "One section without panels: 1 – bridge, 2 – profile, 3 – plug, 4 – concrete tiles on carriers."}
        </Drawing>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-6">
          {intro && (
            <div className="rounded-3xl border border-line bg-white p-5 sm:p-7">
              <h3 className="text-[clamp(1.05rem,6vw,1.5rem)] font-extrabold leading-tight">{bg ? "Защо Amfisol" : "Why Amfisol"}</h3>
              <ul className="mt-4 list-disc space-y-2.5 pl-5 text-lg marker:text-leaf">
                {intro.features.map((f) => <li key={f}>{f}</li>)}
              </ul>
            </div>
          )}
          {intro && <AmfisolSpecs lang={lang} />}
          <div className="rounded-3xl border border-line bg-white p-5 sm:p-7">
            <h3 className="text-[clamp(1.05rem,6vw,1.5rem)] font-extrabold leading-tight">{bg ? "Как се сглобява" : "How it goes together"}</h3>
            <ol className="mt-4 list-decimal space-y-3 pl-6 text-lg marker:font-bold marker:text-brand">
              {steps[lang].map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6">
          <div className="rounded-3xl border border-line bg-white p-5 sm:p-7">
            <h3 className="text-[clamp(1.05rem,6vw,1.5rem)] font-extrabold leading-tight">{bg ? "Части" : "Parts"}</h3>
            <ul className="mt-4 divide-y divide-line">
              {parts.map((p) => (
                <li key={p.art} className="py-3">
                  <p className="font-bold">{p[lang]}</p>
                  <p className="text-muted">{p.size} · {p.kg[i]} kg</p>
                  <p className="text-sm text-muted">
                    {bg ? "Арт. №" : "Art. no."} {p.art}
                    {p.n ? (bg ? ` · ${p.n} бр. в секция` : ` · ${p.n} per section`) : ""}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-muted">{bg ? "Една секция тежи около 13,7 kg, без носачите, скобите и плочите." : "One section weighs about 13.7 kg, without carriers, clamps and tiles."}</p>
          </div>
          <div className="rounded-3xl border border-line bg-white p-5 sm:p-7">
            <h3 className="text-[clamp(1.05rem,6vw,1.5rem)] font-extrabold leading-tight">{bg ? "Документи от производителя" : "Manufacturer's documents"}</h3>
            <ul className="mt-4 space-y-2.5">
              {docs.map((d) => (
                <li key={d.url}>
                  <a href={d.url} target="_blank" rel="noopener" className="font-bold text-brand underline-offset-4 hover:underline">
                    {d[lang]}{d.url.endsWith(".pdf") ? " (PDF)" : ""} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  );
}
