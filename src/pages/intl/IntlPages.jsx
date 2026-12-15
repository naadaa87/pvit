import React, { useMemo, useState } from "react";
import { Search, MapPin, Lock, Navigation, ChevronRight, Globe, Menu, X, Info, Languages } from "lucide-react";
import { C } from "../../styles/tokens.js";
import { Link, useRoute } from "../../lib/router.jsx";
import { useApp } from "../../lib/app-context.jsx";
import { useSEO, ld, SITE } from "../../lib/seo.jsx";
import { CAT1, cat1Of, regionSlug, kindSlug, findBySlug, isIndexable, fmtN } from "../../lib/data.js";
import { trackClick } from "../../lib/track.js";
import { catName, kindName, regionName, formName, priceI18n, CAT_SLUGS, KIND_SLUGS, REGION_SLUGS } from "../../content/taxonomy.js";
import { T, GRADE_TXT } from "../../i18n/strings.js";
import { placeEn, nameRoman } from "../../i18n/romanize.js";
import { LANGS, LANG_LABEL, switchPath, withLang } from "../../i18n/paths.js";
import { Container, SpaceImg, Logo } from "../../components/ui.jsx";
import { NotFoundPage } from "../StaticPages.jsx";

const card = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 18 };
const P = (lang, path) => withLang(path, lang);
const INLANG = { en: "en", zh: "zh-Hans", ja: "ja" };

function where(s, lang) {
  const r = regionName(s.s, lang);
  const g = s.g && s.g !== "확인중" ? placeEn(s.g) : "";
  return g ? `${g}, ${r}` : r;
}
function summary(s, lang) {
  const t = T[lang];
  const g = s.pg ? GRADE_TXT[lang][s.pg][0] : "";
  return t.summaryOf(kindName(s.kind.c3, lang), where(s, lang), g);
}

/* ---------- 머리말·꼬리말 ---------- */
export function LangSwitch({ dark, compact }) {
  const { pathname } = useRoute();
  const [open, setOpen] = useState(false);
  const cur = /^\/(en|zh|ja)(\/|$)/.exec(pathname)?.[1] || "ko";
  return (
    <div style={{ position: "relative" }}>
      <button onClick={() => setOpen(!open)} aria-haspopup="true" aria-expanded={open} aria-label="Language" className="pv-btn" style={{ padding: compact ? "8px 10px" : "8px 12px", borderRadius: 10, background: "transparent", color: dark ? "#fff" : C.text, fontSize: 13.5 }}>
        <Globe size={15} /> {compact ? cur.toUpperCase() : LANG_LABEL[cur]}
      </button>
      {open && (
        <div role="menu" style={{ position: "absolute", right: 0, top: "110%", background: "#fff", border: `1px solid ${C.line}`, borderRadius: 12, boxShadow: "0 12px 30px rgba(16,22,43,.14)", padding: 6, zIndex: 300, minWidth: 140 }}>
          {LANGS.map((l) => (
            <Link key={l} to={switchPath(pathname, l)} onClick={() => setOpen(false)} hrefLang={l} role="menuitem"
              style={{ display: "block", padding: "9px 12px", borderRadius: 8, textDecoration: "none", color: l === cur ? C.violet : C.text, fontWeight: l === cur ? 900 : 600, fontSize: 14, background: l === cur ? C.violetSoft : "transparent" }}>
              {LANG_LABEL[l]}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function IntlHeader({ lang }) {
  const t = T[lang];
  const { pathname } = useRoute();
  const [open, setOpen] = useState(false);
  const nav = [["/", t.nav.home], ["/search", t.nav.search], ["/guide", t.nav.guide], ["/faq", t.nav.faq], ["/about", t.nav.about]];
  const active = (p) => pathname === P(lang, p);
  return (
    <header style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(255,255,255,.9)", backdropFilter: "blur(14px)", borderBottom: `1px solid ${C.line}` }}>
      <Container className="flex items-center justify-between" style={{ height: 64 }}>
        <div className="flex items-center gap-6">
          <Link to={P(lang, "/")} className="flex items-center gap-2" style={{ textDecoration: "none" }} aria-label="PVIT">
            <span style={{ width: 34, height: 34, borderRadius: 10, display: "grid", placeItems: "center", background: `linear-gradient(135deg, ${C.violet}, ${C.violet2})` }}><Lock size={17} color="#fff" strokeWidth={2.6} /></span>
            <span style={{ fontSize: 21, fontWeight: 900, color: C.ink }}>PVIT<span style={{ color: C.violet2 }}>.</span></span>
          </Link>
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
            {nav.map(([p, l]) => <Link key={p} to={P(lang, p)} className="pv-btn" style={{ background: active(p) ? C.violetSoft : "transparent", color: active(p) ? C.violet : C.text, padding: "8px 12px", borderRadius: 10, fontSize: 14.5 }}>{l}</Link>)}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <LangSwitch />
          <button className="lg:hidden" aria-label="Menu" style={{ background: "none", border: "none", padding: 8 }} onClick={() => setOpen(!open)}>{open ? <X size={24} /> : <Menu size={24} />}</button>
        </div>
      </Container>
      {open && (
        <div className="lg:hidden" style={{ borderTop: `1px solid ${C.line}`, background: "#fff" }}>
          <Container className="py-2">
            {nav.map(([p, l]) => <Link key={p} to={P(lang, p)} onClick={() => setOpen(false)} className="pv-btn w-full" style={{ justifyContent: "flex-start", padding: "13px 12px", background: "transparent", color: C.text }}>{l}</Link>)}
          </Container>
        </div>
      )}
    </header>
  );
}

export function IntlFooter({ lang }) {
  const t = T[lang];
  const item = { display: "block", color: C.subDark, fontSize: 13.5, padding: "5px 0", textDecoration: "none" };
  return (
    <footer style={{ background: C.ink, color: "#fff", marginTop: 80 }}>
      <Container className="py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div style={{ fontWeight: 900, fontSize: 20 }}>PVIT<span style={{ color: C.violet2 }}>.</span></div>
            <p style={{ color: C.subDark, fontSize: 13.5, marginTop: 10, lineHeight: 1.7 }}>{t.footer}</p>
          </div>
          <div>
            <div style={{ fontWeight: 800, marginBottom: 10 }}>{t.catTitle}</div>
            {Object.keys(CAT1).map((c) => <Link key={c} to={P(lang, `/category/${CAT_SLUGS[c]}`)} style={item}>{catName(c, lang)}</Link>)}
          </div>
          <div>
            <div style={{ fontWeight: 800, marginBottom: 10 }}>{t.regionTitle}</div>
            {["서울", "부산", "제주", "경기", "대구", "인천", "대전", "강원"].map((r) => <Link key={r} to={P(lang, `/region/${REGION_SLUGS[r]}`)} style={item}>{regionName(r, lang)}</Link>)}
          </div>
          <div>
            <div style={{ fontWeight: 800, marginBottom: 10 }}>PVIT</div>
            <Link to={P(lang, "/guide")} style={item}>{t.nav.guide}</Link>
            <Link to={P(lang, "/faq")} style={item}>{t.nav.faq}</Link>
            <Link to={P(lang, "/about")} style={item}>{t.nav.about}</Link>
            {LANGS.filter((l) => l !== lang).map((l) => <Link key={l} to={l === "ko" ? "/" : `/${l}`} hrefLang={l} style={item}>{LANG_LABEL[l]}</Link>)}
          </div>
        </div>
        <div style={{ borderTop: "1px solid rgba(255,255,255,.1)", marginTop: 30, paddingTop: 18, fontSize: 12.5, color: "rgba(255,255,255,.45)" }}>© 2026 PVIT · pvit.kr</div>
      </Container>
    </footer>
  );
}

/* ---------- 공통 조각 ---------- */
function GradeChip({ pg, lang, dark }) {
  if (!pg) return null;
  const col = { S: "#7C3AED", A: "#2563EB", B: "#64748B" }[pg];
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 9px", borderRadius: 999, background: dark ? "rgba(255,255,255,.18)" : `${col}16`, color: dark ? "#fff" : col, fontSize: 11.5, fontWeight: 900 }}><Lock size={11} /> {GRADE_TXT[lang][pg][0]}</span>;
}

function IntlCard({ s, lang }) {
  const rom = nameRoman(s.n);
  return (
    <article className="pv-card" style={{ ...card, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <Link to={P(lang, `/space/${s.id}`)} style={{ display: "block", position: "relative" }} aria-label={s.n}>
        <SpaceImg space={s} style={{ height: 150 }} />
        <div className="flex gap-1.5" style={{ position: "absolute", left: 10, top: 10 }}>
          {s.v ? <span style={{ background: "rgba(255,255,255,.92)", color: "#2A62C9", fontSize: 11, fontWeight: 900, borderRadius: 99, padding: "3px 8px" }}>{T[lang].verified}</span> : null}
          <GradeChip pg={s.pg} lang={lang} dark />
        </div>
      </Link>
      <div style={{ padding: "14px 16px", flex: 1 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: cat1Of(s.kind.c1).color }}>{kindName(s.kind.c3, lang)}</div>
        <Link to={P(lang, `/space/${s.id}`)} style={{ textDecoration: "none" }}><h3 lang="ko" style={{ fontSize: 16, fontWeight: 900, color: C.ink, margin: "4px 0 0" }}>{s.n}</h3></Link>
        {rom && <div style={{ fontSize: 12, color: C.sub }}>{rom}</div>}
        <div className="flex items-center gap-1" style={{ fontSize: 12.5, color: C.sub, marginTop: 6 }}><MapPin size={12} /> {where(s, lang)}</div>
        <div style={{ fontSize: 12.5, color: C.text, fontWeight: 700, marginTop: 4 }}>{priceI18n(s.kind.price, lang)}</div>
      </div>
    </article>
  );
}

function Grades({ lang }) {
  const t = T[lang];
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {["S", "A", "B"].map((g) => (
        <div key={g} style={{ ...card, padding: 16 }}>
          <GradeChip pg={g} lang={lang} />
          <div style={{ fontSize: 13.5, color: C.text, marginTop: 8, lineHeight: 1.6 }}>{GRADE_TXT[lang][g][1]}</div>
        </div>
      ))}
    </div>
  );
}

function Notice({ lang }) {
  return <div className="flex gap-2" style={{ background: "#FFF8E6", border: "1px solid #FFE3A3", borderRadius: 12, padding: "11px 14px", fontSize: 13, color: "#7A5A00", lineHeight: 1.6 }}><Info size={15} style={{ flexShrink: 0, marginTop: 2 }} /> {T[lang].notice}</div>;
}

/* ---------- 홈 ---------- */
export function IntlHome({ lang }) {
  const t = T[lang];
  const { data } = useApp();
  const { navigate } = useRoute();
  const [q, setQ] = useState("");
  const [sido, setSido] = useState("");
  const sidoList = useMemo(() => Object.keys(data.regionCount).sort((a, b) => data.regionCount[b] - data.regionCount[a]), [data]);
  const picks = useMemo(() => {
    const seen = new Set(); const out = [];
    for (const s of data.spaces) { if (s.v && !seen.has(s.k)) { seen.add(s.k); out.push(s); } if (out.length >= 8) break; }
    return out;
  }, [data]);
  useSEO({
    title: lang === "en" ? "PVIT — Private spaces in Korea: private saunas, party rooms, private dining" : lang === "zh" ? "PVIT — 韩国私享空间：私人桑拿、派对房、包间餐厅" : "PVIT — 韓国のプライベート空間：貸切サウナ・パーティールーム・個室レストラン",
    description: t.heroSub,
    path: `/${lang}`,
    jsonLd: [ld.org(), ld.website(), ld.faq(t.faq)],
  });
  const go = () => navigate({ path: P(lang, "/search"), query: { q, sido } });

  return (
    <div lang={INLANG[lang]}>
      <section style={{ background: "radial-gradient(900px 420px at 8% -10%, rgba(109,91,255,.13), transparent 60%), radial-gradient(700px 380px at 95% 10%, rgba(255,77,109,.08), transparent 55%), #fff", borderBottom: `1px solid ${C.line}` }}>
        <Container className="py-14 sm:py-20">
          <div style={{ maxWidth: 760 }}>
            <div style={{ display: "inline-flex", gap: 7, padding: "7px 14px", borderRadius: 999, background: C.violetSoft, color: C.violet, fontSize: 12.5, fontWeight: 800, marginBottom: 18 }}>{t.heroBadge(fmtN(data.total), Object.keys(data.catCount).length)}</div>
            <h1 style={{ fontSize: "clamp(32px, 6vw, 54px)", fontWeight: 900, color: C.ink, lineHeight: 1.15, letterSpacing: "-0.02em", margin: 0 }}>
              {t.heroTitle1}<br /><span style={{ background: `linear-gradient(90deg, ${C.violet}, ${C.violet2})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{t.heroTitle2}</span>
            </h1>
            <p style={{ color: C.sub, fontSize: "clamp(15px,2vw,18px)", marginTop: 18, lineHeight: 1.65 }}>{t.heroSub}</p>
            <form onSubmit={(e) => { e.preventDefault(); go(); }} role="search" style={{ background: "#fff", borderRadius: 18, padding: 12, marginTop: 26, boxShadow: "0 18px 50px rgba(16,22,43,.12)", border: `1px solid ${C.line}` }}>
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
                <select className="pv-select sm:col-span-2" value={sido} onChange={(e) => setSido(e.target.value)} aria-label="Region">
                  <option value="">{t.allRegions}</option>
                  {sidoList.map((s) => <option key={s} value={s}>{regionName(s, lang)} ({data.regionCount[s]})</option>)}
                </select>
                <input className="pv-input sm:col-span-3" placeholder={t.searchPh} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
                <button className="pv-btn pv-primary" style={{ padding: 12, borderRadius: 12 }}><Search size={17} /> {t.searchBtn}</button>
              </div>
            </form>
          </div>
        </Container>
      </section>

      <Container className="py-10">
        <h2 style={{ fontSize: 22, fontWeight: 900, color: C.ink }}>{t.whatTitle}</h2>
        <p style={{ color: C.sub, fontSize: 15, lineHeight: 1.7, maxWidth: 760, marginTop: 8 }}>{t.whatBody}</p>
        <div style={{ marginTop: 16 }}><Grades lang={lang} /></div>
      </Container>

      <Container className="py-6">
        <h2 style={{ fontSize: 22, fontWeight: 900, color: C.ink, marginBottom: 14 }}>{t.catTitle}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Object.entries(CAT1).map(([name, m]) => (
            <Link key={name} to={P(lang, `/category/${m.slug}`)} className="pv-card" style={{ ...card, padding: "18px 12px", textAlign: "center", textDecoration: "none" }}>
              <span style={{ width: 44, height: 44, margin: "0 auto 8px", borderRadius: 13, display: "grid", placeItems: "center", background: `${m.color}1A` }}><m.Icon size={21} color={m.color} /></span>
              <div style={{ fontWeight: 800, fontSize: 13.5, color: C.ink }}>{catName(name, lang)}</div>
              <div style={{ fontSize: 11.5, color: C.sub, marginTop: 3 }}>{t.places(data.catCount[name] || 0)}</div>
            </Link>
          ))}
        </div>
      </Container>

      <Container className="py-8">
        <div className="flex items-end justify-between">
          <div><h2 style={{ fontSize: 22, fontWeight: 900, color: C.ink, margin: 0 }}>{t.pickTitle}</h2><div style={{ fontSize: 13.5, color: C.sub, marginTop: 4 }}>{t.pickSub}</div></div>
          <Link to={P(lang, "/search")} className="pv-link" style={{ fontSize: 14 }}>{t.viewAll} →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" style={{ marginTop: 14 }}>{picks.map((s) => <IntlCard key={s.id} s={s} lang={lang} />)}</div>
      </Container>

      <Container className="py-6">
        <h2 style={{ fontSize: 22, fontWeight: 900, color: C.ink, marginBottom: 12 }}>{t.regionTitle}</h2>
        <div className="flex flex-wrap gap-2">
          {sidoList.map((s) => <Link key={s} to={P(lang, `/region/${regionSlug(s)}`)} className="pv-chip"><MapPin size={12} /> {regionName(s, lang)} · {data.regionCount[s]}</Link>)}
        </div>
      </Container>

      <Container className="py-8"><FaqBlock lang={lang} /></Container>
    </div>
  );
}

function FaqBlock({ lang }) {
  const t = T[lang];
  return (
    <section>
      <h2 style={{ fontSize: 22, fontWeight: 900, color: C.ink, marginBottom: 12 }}>{t.faqTitle}</h2>
      {t.faq.map(([q, a]) => (
        <details key={q} style={{ ...card, padding: "14px 18px", marginBottom: 8 }}>
          <summary style={{ fontWeight: 800, cursor: "pointer", color: C.ink }}>{q}</summary>
          <p style={{ fontSize: 14.5, color: C.text, lineHeight: 1.7, margin: "10px 0 0" }}>{a}</p>
        </details>
      ))}
    </section>
  );
}

/* ---------- 목록 (검색·카테고리·지역 공용) ---------- */
function IntlList({ lang, spaces, initial = {} }) {
  const t = T[lang];
  const { data } = useApp();
  const { query } = useRoute();
  const [q, setQ] = useState(initial.q ?? query.q ?? "");
  const [sido, setSido] = useState(initial.sido ?? query.sido ?? "");
  const [c1, setC1] = useState(initial.c1 ?? "");
  const [pg, setPg] = useState("");
  const [n, setN] = useState(24);
  const list = useMemo(() => {
    let a = spaces;
    if (sido && !initial.lockSido) a = a.filter((s) => s.s === sido);
    if (c1 && !initial.lockC1) a = a.filter((s) => s.kind.c1 === c1);
    if (pg) a = a.filter((s) => s.pg === pg);
    if (q.trim()) {
      const k = q.trim().toLowerCase();
      a = a.filter((s) => [s.n, s.desc, s.q, s.kind.c3, kindName(s.kind.c3, lang), catName(s.kind.c1, lang), regionName(s.s, lang), nameRoman(s.n)].join(" ").toLowerCase().includes(k));
    }
    return [...a].sort((x, y) => (y.v || 0) - (x.v || 0));
  }, [spaces, q, sido, c1, pg, lang]);
  const sidoList = Object.keys(data.regionCount).sort((a, b) => data.regionCount[b] - data.regionCount[a]);
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" style={{ marginBottom: 14 }}>
        <input className="pv-input col-span-2 sm:col-span-1" placeholder={t.searchPh} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        {!initial.lockSido && <select className="pv-select" value={sido} onChange={(e) => setSido(e.target.value)} aria-label="Region"><option value="">{t.allRegions}</option>{sidoList.map((s) => <option key={s} value={s}>{regionName(s, lang)}</option>)}</select>}
        {!initial.lockC1 && <select className="pv-select" value={c1} onChange={(e) => setC1(e.target.value)} aria-label="Category"><option value="">{t.allCats}</option>{Object.keys(CAT1).map((c) => <option key={c} value={c}>{catName(c, lang)}</option>)}</select>}
        <select className="pv-select" value={pg} onChange={(e) => setPg(e.target.value)} aria-label="Privacy"><option value="">{t.privacyAll}</option>{["S", "A", "B"].map((g) => <option key={g} value={g}>{GRADE_TXT[lang][g][0]}</option>)}</select>
      </div>
      <div style={{ fontSize: 13.5, color: C.sub, fontWeight: 700, marginBottom: 10 }}>{t.results(list.length)}</div>
      {list.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">{list.slice(0, n).map((s) => <IntlCard key={s.id} s={s} lang={lang} />)}</div>
      ) : <div style={{ ...card, padding: 30, textAlign: "center", color: C.sub }}>{t.none}</div>}
      {list.length > n && <div style={{ textAlign: "center", marginTop: 18 }}><button className="pv-btn pv-ghost" style={{ padding: "12px 22px", borderRadius: 12 }} onClick={() => setN(n + 24)}>+ {Math.min(24, list.length - n)}</button></div>}
    </>
  );
}

export function IntlSearch({ lang }) {
  const t = T[lang];
  const { data } = useApp();
  useSEO({ title: t.searchTitle, description: t.heroSub, path: `/${lang}/search`, jsonLd: [ld.breadcrumb([{ name: "PVIT", path: `/${lang}` }, { name: t.nav.search, path: `/${lang}/search` }])] });
  return (
    <Container className="py-8" lang={INLANG[lang]}>
      <h1 style={{ fontSize: "clamp(24px,4vw,34px)", fontWeight: 900, color: C.ink, margin: "0 0 6px" }}>{t.searchTitle}</h1>
      <p style={{ color: C.sub, fontSize: 14, marginBottom: 18 }}>{t.langNote}</p>
      <IntlList lang={lang} spaces={data.spaces} />
    </Container>
  );
}

export function IntlCategory({ lang, slug }) {
  const t = T[lang];
  const { data } = useApp();
  const c1 = Object.keys(CAT_SLUGS).find((k) => CAT_SLUGS[k] === slug);
  const c3 = !c1 ? Object.keys(KIND_SLUGS).find((k) => KIND_SLUGS[k] === slug) || findBySlug(KIND_SLUGS, slug) : null;
  const spaces = useMemo(() => data.spaces.filter((s) => (c1 ? s.kind.c1 === c1 : s.kind.c3 === c3)), [data, c1, c3]);
  const name = c1 ? catName(c1, lang) : kindName(c3, lang);
  const kinds = c1 ? [...new Set(data.spaces.filter((s) => s.kind.c1 === c1).map((s) => s.kind.c3))] : [];
  useSEO({
    title: lang === "en" ? `${name} in Korea — private venues by city` : lang === "zh" ? `韩国${name} — 按城市查找` : `韓国の${name} — 都市別にさがす`,
    description: t.catIntro(name, spaces.length),
    path: `/${lang}/category/${slug}`,
    noindex: !spaces.length,
    jsonLd: [ld.breadcrumb([{ name: "PVIT", path: `/${lang}` }, { name, path: `/${lang}/category/${slug}` }]), ld.itemList(name, spaces.slice(0, 30).map((s) => ({ name: s.n, path: `/${lang}/space/${s.id}` })))],
  });
  if (!spaces.length) return <NotFoundPage />;
  return (
    <Container className="py-8" lang={INLANG[lang]}>
      <div style={{ fontSize: 12.5, color: C.sub }}><Link to={P(lang, "/")} style={{ color: C.sub }}>PVIT</Link> › {name}</div>
      <h1 style={{ fontSize: "clamp(24px,4vw,34px)", fontWeight: 900, color: C.ink, margin: "8px 0 6px" }}>{name}</h1>
      <p style={{ color: C.sub, fontSize: 15, lineHeight: 1.65, maxWidth: 760 }}>{t.catIntro(name, spaces.length)}</p>
      {c3 && <p style={{ color: C.text, fontSize: 14, marginTop: 6 }}>{t.detail.form}: {formName(spaces[0].kind.form, lang)} · {t.detail.price}: {priceI18n(spaces[0].kind.price, lang)}</p>}
      {kinds.length > 1 && <div className="flex flex-wrap gap-2" style={{ margin: "12px 0" }}>{kinds.map((k) => <Link key={k} to={P(lang, `/category/${kindSlug(k)}`)} className="pv-chip">{kindName(k, lang)}</Link>)}</div>}
      <div style={{ marginTop: 14 }}><IntlList lang={lang} spaces={spaces} initial={{ lockC1: true }} /></div>
    </Container>
  );
}

export function IntlRegion({ lang, slug }) {
  const t = T[lang];
  const { data } = useApp();
  const sido = Object.keys(REGION_SLUGS).find((k) => REGION_SLUGS[k] === slug);
  const spaces = useMemo(() => data.spaces.filter((s) => s.s === sido), [data, sido]);
  const name = sido ? regionName(sido, lang) : slug;
  useSEO({
    title: lang === "en" ? `Private spaces in ${name}, Korea` : lang === "zh" ? `${name}私享空间` : `${name}のプライベート空間`,
    description: t.regionIntro(name, spaces.length),
    path: `/${lang}/region/${slug}`,
    noindex: !spaces.length,
    jsonLd: [ld.breadcrumb([{ name: "PVIT", path: `/${lang}` }, { name, path: `/${lang}/region/${slug}` }]), ld.itemList(name, spaces.slice(0, 30).map((s) => ({ name: s.n, path: `/${lang}/space/${s.id}` })))],
  });
  if (!spaces.length) return <NotFoundPage />;
  return (
    <Container className="py-8" lang={INLANG[lang]}>
      <div style={{ fontSize: 12.5, color: C.sub }}><Link to={P(lang, "/")} style={{ color: C.sub }}>PVIT</Link> › {name}</div>
      <h1 style={{ fontSize: "clamp(24px,4vw,34px)", fontWeight: 900, color: C.ink, margin: "8px 0 6px" }}>{lang === "en" ? `Private spaces in ${name}` : lang === "zh" ? `${name}的私享空间` : `${name}のプライベート空間`}</h1>
      <p style={{ color: C.sub, fontSize: 15, lineHeight: 1.65 }}>{t.regionIntro(name, spaces.length)}</p>
      <div style={{ marginTop: 14 }}><IntlList lang={lang} spaces={spaces} initial={{ lockSido: true }} /></div>
    </Container>
  );
}

/* ---------- 상세 ---------- */
export function IntlSpace({ lang, id }) {
  const t = T[lang];
  const d = t.detail;
  const { data } = useApp();
  const s = data.byId[id];
  if (!s) return <NotFoundPage />;
  const k = s.kind;
  const rom = nameRoman(s.n);
  const sum = summary(s, lang);
  const similar = data.spaces.filter((x) => x.k === s.k && x.id !== s.id).sort((a, b) => (a.s === s.s ? -1 : 0) - (b.s === s.s ? -1 : 0)).slice(0, 4);
  const index = isIndexable(s);
  useSEO({
    title: lang === "en" ? `${s.n}${rom ? ` (${rom})` : ""} — ${kindName(k.c3, lang)} in ${regionName(s.s, lang)}` : `${s.n} — ${regionName(s.s, lang)} ${kindName(k.c3, lang)}`,
    description: `${sum} ${formName(k.form, lang)}. ${priceI18n(k.price, lang)}.`.slice(0, 160),
    path: `/${lang}/space/${s.id}`,
    noindex: !index,
    jsonLd: [
      ld.breadcrumb([{ name: "PVIT", path: `/${lang}` }, { name: catName(k.c1, lang), path: `/${lang}/category/${cat1Of(k.c1).slug}` }, { name: s.n, path: `/${lang}/space/${s.id}` }]),
      ...(index ? [ld.place(s, { description: sum, alternateName: rom || undefined, path: `/${lang}/space/${s.id}` })] : []),
    ],
  });
  const Row = ({ k: label, v }) => v ? <div className="flex gap-3" style={{ padding: "10px 0", borderBottom: `1px solid ${C.line}`, fontSize: 14 }}><span style={{ width: 130, flexShrink: 0, color: C.sub, fontWeight: 700 }}>{label}</span><span style={{ color: C.text }}>{v}</span></div> : null;

  return (
    <Container className="py-8" lang={INLANG[lang]}>
      <div style={{ fontSize: 12.5, color: C.sub }}><Link to={P(lang, "/")} style={{ color: C.sub }}>PVIT</Link> › <Link to={P(lang, `/category/${kindSlug(k.c3)}`)} style={{ color: C.sub }}>{kindName(k.c3, lang)}</Link></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" style={{ marginTop: 12 }}>
        <div className="lg:col-span-2">
          <SpaceImg space={s} style={{ height: 240, borderRadius: 20 }} iconSize={60} />
          <div className="flex flex-wrap gap-2" style={{ marginTop: 16 }}>
            {s.v ? <span style={{ background: "rgba(66,133,244,.14)", color: "#2A62C9", fontSize: 12, fontWeight: 900, borderRadius: 99, padding: "4px 10px" }}>{t.verified}</span> : <span style={{ background: "rgba(255,176,32,.14)", color: "#B57E00", fontSize: 12, fontWeight: 900, borderRadius: 99, padding: "4px 10px" }}>{t.pending}</span>}
            <GradeChip pg={s.pg} lang={lang} />
          </div>
          <h1 lang="ko" style={{ fontSize: "clamp(26px,4.5vw,36px)", fontWeight: 900, color: C.ink, margin: "10px 0 0" }}>{s.n}</h1>
          {rom && <div style={{ fontSize: 15, color: C.sub, marginTop: 2 }}>{d.romanized}: {rom}</div>}
          <p style={{ fontSize: 16, color: C.text, marginTop: 12, lineHeight: 1.7 }}>{sum} {formName(k.form, lang)}.</p>
          <section style={{ ...card, padding: "6px 18px", marginTop: 16 }}>
            <Row k={d.kind} v={`${kindName(k.c3, lang)} · ${catName(k.c1, lang)}`} />
            <Row k={d.region} v={where(s, lang)} />
            <Row k={d.address} v={s.a ? <span lang="ko">{s.a}</span> : null} />
            <Row k={d.privacy} v={s.pg ? `${GRADE_TXT[lang][s.pg][0]} — ${GRADE_TXT[lang][s.pg][1]}` : null} />
            <Row k={d.form} v={formName(k.form, lang)} />
            <Row k={d.price} v={<>{priceI18n(k.price, lang)}<div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{d.priceNote}</div></>} />
            <Row k={d.koName} v={<span lang="ko">{s.n}</span>} />
          </section>
          {s.desc && (
            <section style={{ marginTop: 18 }}>
              <h2 style={{ fontSize: 17, fontWeight: 900, color: C.ink }}>{d.original}</h2>
              <p lang="ko" style={{ fontSize: 14.5, color: C.text, lineHeight: 1.7, background: "#F7F8FB", borderRadius: 12, padding: "12px 14px", marginTop: 8 }}>{s.desc}</p>
            </section>
          )}
          <section style={{ marginTop: 18 }}>
            <h2 style={{ fontSize: 19, fontWeight: 900, color: C.ink }}>{d.howTitle}</h2>
            <ol style={{ paddingLeft: 20, margin: "8px 0 0", fontSize: 14.5, color: C.text, lineHeight: 1.8 }}>{d.how.map((x) => <li key={x}>{x}</li>)}</ol>
          </section>
          <div style={{ marginTop: 16 }}><Notice lang={lang} /></div>
        </div>
        <aside>
          <div style={{ ...card, padding: 18, position: "sticky", top: 80, display: "flex", flexDirection: "column", gap: 8 }}>
            <a href={s.naver} target="_blank" rel="noopener noreferrer nofollow" onClick={() => trackClick("naver", s.id)} className="pv-btn w-full" style={{ padding: 13, borderRadius: 13, background: C.naver, color: "#fff" }}><Navigation size={16} /> {d.naver}</a>
            <a href={s.google} target="_blank" rel="noopener noreferrer nofollow" onClick={() => trackClick("google", s.id)} className="pv-btn pv-ghost w-full" style={{ padding: 13, borderRadius: 13 }}><MapPin size={16} /> {d.google}</a>
            <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.6 }}>{d.mapNote}</div>
            <Link to={`/space/${s.id}`} hrefLang="ko" className="pv-link flex items-center gap-1" style={{ fontSize: 13, marginTop: 4 }}><Languages size={13} /> {t.koSite}</Link>
          </div>
        </aside>
      </div>
      {similar.length > 0 && (
        <section style={{ marginTop: 34 }}>
          <h2 style={{ fontSize: 20, fontWeight: 900, color: C.ink, marginBottom: 12 }}>{d.similar}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">{similar.map((x) => <IntlCard key={x.id} s={x} lang={lang} />)}</div>
        </section>
      )}
    </Container>
  );
}

/* ---------- 안내·FAQ·소개 ---------- */
export function IntlGuide({ lang }) {
  const t = T[lang];
  useSEO({ title: t.guideTitle, description: t.guideIntro, path: `/${lang}/guide`, type: "article", alternates: null,
    jsonLd: [ld.howto(t.guideTitle, t.guide), ld.breadcrumb([{ name: "PVIT", path: `/${lang}` }, { name: t.nav.guide, path: `/${lang}/guide` }])] });
  return (
    <Container className="py-10" style={{ maxWidth: 820 }} lang={INLANG[lang]}>
      <h1 style={{ fontSize: "clamp(26px,4.5vw,36px)", fontWeight: 900, color: C.ink, margin: 0 }}>{t.guideTitle}</h1>
      <p style={{ color: C.sub, fontSize: 15.5, marginTop: 10, lineHeight: 1.65 }}>{t.guideIntro}</p>
      {t.guide.map(([h, b]) => (
        <section key={h} style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 19, fontWeight: 900, color: C.ink }}>{h}</h2>
          <p style={{ fontSize: 15, color: C.text, lineHeight: 1.75, marginTop: 6 }}>{b}</p>
        </section>
      ))}
      <section style={{ ...card, padding: 18, marginTop: 26 }}>
        <h2 style={{ fontSize: 17, fontWeight: 900, color: C.ink }}>{t.phrases}</h2>
        {t.phraseList.map(([a, b]) => <div key={a} className="flex justify-between flex-wrap gap-2" style={{ padding: "9px 0", borderBottom: `1px solid ${C.line}`, fontSize: 14.5 }}><span>{a}</span><b lang="ko">{b}</b></div>)}
      </section>
      <div style={{ marginTop: 20 }}><Grades lang={lang} /></div>
      <Link to={P(lang, "/search")} className="pv-btn pv-primary" style={{ marginTop: 22, padding: "13px 22px", borderRadius: 13 }}><Search size={16} /> {t.nav.search}</Link>
    </Container>
  );
}

export function IntlFaq({ lang }) {
  const t = T[lang];
  useSEO({ title: t.faqTitle, description: t.faq[0][1], path: `/${lang}/faq`, jsonLd: [ld.faq(t.faq)] });
  return <Container className="py-10" style={{ maxWidth: 820 }} lang={INLANG[lang]}><h1 className="sr-only">{t.faqTitle}</h1><FaqBlock lang={lang} /></Container>;
}

export function IntlAbout({ lang }) {
  const t = T[lang];
  const { data } = useApp();
  useSEO({ title: t.aboutTitle, description: t.about[0], path: `/${lang}/about`, jsonLd: [ld.org()] });
  return (
    <Container className="py-10" style={{ maxWidth: 820 }} lang={INLANG[lang]}>
      <h1 style={{ fontSize: "clamp(26px,4.5vw,36px)", fontWeight: 900, color: C.ink, margin: 0 }}>{t.aboutTitle}</h1>
      {t.about.map((p) => <p key={p} style={{ fontSize: 15.5, color: C.text, lineHeight: 1.8, marginTop: 14 }}>{p}</p>)}
      <div className="grid grid-cols-3 gap-3" style={{ marginTop: 20 }}>
        {[[fmtN(data.total), t.places("").trim() || "venues"], [Object.keys(data.kindCount).length, "types"], [Object.keys(data.regionCount).length, "regions"]].map(([n, l], i) => (
          <div key={i} style={{ ...card, padding: 16, textAlign: "center" }}><div style={{ fontSize: 26, fontWeight: 900, color: C.violet }}>{n}</div><div style={{ fontSize: 12.5, color: C.sub }}>{[lang === "en" ? "venues" : lang === "zh" ? "场所" : "施設", lang === "en" ? "venue types" : lang === "zh" ? "类型" : "タイプ", lang === "en" ? "provinces & cities" : lang === "zh" ? "省市" : "道・市"][i]}</div></div>
        ))}
      </div>
      <div style={{ marginTop: 20 }}><Grades lang={lang} /></div>
    </Container>
  );
}
