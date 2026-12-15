import React, { useMemo } from "react";
import { Lock, CheckCircle2, XCircle, Database, BookOpen, Download } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { useSEO, ld, SITE } from "../lib/seo.jsx";
import { CAT1, kindSlug, regionSlug, fmtN } from "../lib/data.js";
import { statsOf } from "../lib/insights.js";
import { STANDARD, GLOSSARY } from "../content/reference.js";
import { Container, Breadcrumb } from "../components/ui.jsx";

const card = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 18, padding: 20 };
const H2 = ({ children, id }) => <h2 id={id} style={{ fontSize: 21, fontWeight: 900, color: C.ink, margin: "34px 0 12px" }}>{children}</h2>;
const GCOL = { S: "#7C3AED", A: "#2563EB", B: "#64748B" };

/* /standard — 프라이빗 공간 기준과 등급 */
export function StandardPage() {
  const { data } = useApp();
  const st = useMemo(() => statsOf(data.spaces), [data]);
  const faq = [
    ["프라이빗 공간이란 무엇인가요?", STANDARD.definition],
    ...STANDARD.grades.map((g) => [`프빗 ${g.g}등급(${g.name})은 무슨 뜻인가요?`, `${g.short} ${g.checks.join(", ")}. 예: ${g.examples}.`]),
    ["프빗 정보는 어떻게 조사하나요?", STANDARD.method.slice(0, 3).join(" ")],
  ];
  useSEO({
    title: "프라이빗 공간 기준 — 프빗 S·A·B 등급과 정보 검증 단계",
    description: "프빗은 '모르는 사람이 우리 공간에 들어올 수 있는가'로 프라이빗을 판단합니다. 독채·단독(S), 독립룸(A), 구획형(B) 등급 기준과 조사 방법, 검증 단계를 공개합니다.",
    path: "/standard",
    type: "article",
    jsonLd: [
      ld.breadcrumb([{ name: "홈", path: "/" }, { name: "프라이빗 공간 기준", path: "/standard" }]),
      ld.faq(faq),
      { "@context": "https://schema.org", "@type": "DefinedTermSet", name: "프빗 프라이빗 등급", url: SITE.url + "/standard",
        hasDefinedTerm: STANDARD.grades.map((g) => ({ "@type": "DefinedTerm", termCode: g.g, name: `${g.g} · ${g.name}`, description: `${g.short} ${g.checks.join(". ")}` })) },
    ],
  });
  return (
    <Container className="py-10" style={{ maxWidth: 920 }}>
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "프라이빗 공간 기준" }]} />
      <h1 style={{ fontSize: "clamp(26px,4.5vw,38px)", fontWeight: 900, color: C.ink, margin: "6px 0 0", letterSpacing: "-0.02em" }}>프라이빗 공간 기준</h1>
      <section className="pv-answer" style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12.5, fontWeight: 900, color: C.violet }}>정의</div>
        <p style={{ fontSize: 16, color: C.text, lineHeight: 1.8, margin: "6px 0 0" }}>{STANDARD.definition}</p>
      </section>

      <H2 id="grades">프라이빗 구조 등급 (S · A · B)</H2>
      <p style={{ fontSize: 15, color: C.sub, lineHeight: 1.7 }}>현재 등록된 {fmtN(st.n)}곳 중 S등급 {st.pg.S || 0}곳, A등급 {st.pg.A || 0}곳, B등급 {st.pg.B || 0}곳입니다.</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3" style={{ marginTop: 12 }}>
        {STANDARD.grades.map((g) => (
          <div key={g.g} style={{ ...card, borderTop: `4px solid ${GCOL[g.g]}` }}>
            <div className="flex items-center gap-2"><span style={{ fontSize: 26, fontWeight: 900, color: GCOL[g.g] }}>{g.g}</span><span style={{ fontWeight: 900, fontSize: 16 }}>{g.name}</span></div>
            <p style={{ fontSize: 14, color: C.text, margin: "8px 0 10px", lineHeight: 1.6 }}>{g.short}</p>
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>{g.checks.map((c) => <li key={c} className="flex gap-2" style={{ fontSize: 13.5, color: C.text, padding: "4px 0" }}><CheckCircle2 size={14} color={GCOL[g.g]} style={{ flexShrink: 0, marginTop: 3 }} /> {c}</li>)}</ul>
            <div style={{ fontSize: 12.5, color: C.sub, marginTop: 10, lineHeight: 1.6 }}>예: {g.examples}</div>
          </div>
        ))}
      </div>

      <H2 id="verify">정보 검증 단계</H2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {STANDARD.verify.map((v, i) => (
          <div key={v.name} style={{ ...card, padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 900, color: C.violet }}>단계 {i + 1}</div>
            <div style={{ fontWeight: 900, fontSize: 16, marginTop: 2 }}>{v.name}</div>
            <div style={{ fontSize: 13.5, color: C.sub, marginTop: 4, lineHeight: 1.6 }}>{v.desc}</div>
          </div>
        ))}
      </div>

      <H2 id="method">조사 방법</H2>
      <ol style={{ paddingLeft: 20, fontSize: 15, color: C.text, lineHeight: 1.85 }}>{STANDARD.method.map((m) => <li key={m}>{m}</li>)}</ol>

      <H2 id="exclude">프빗에 싣지 않는 곳</H2>
      <ul style={{ listStyle: "none", padding: 0 }}>{STANDARD.exclude.map((x) => <li key={x} className="flex gap-2" style={{ fontSize: 15, padding: "5px 0" }}><XCircle size={16} color={C.coral} style={{ flexShrink: 0, marginTop: 3 }} /> {x}</li>)}</ul>

      <div className="flex flex-wrap gap-2" style={{ marginTop: 26 }}>
        <Link to="/glossary" className="pv-btn pv-ghost" style={{ padding: "11px 16px", borderRadius: 12 }}><BookOpen size={15} /> 프라이빗 공간 용어집</Link>
        <Link to="/data" className="pv-btn pv-ghost" style={{ padding: "11px 16px", borderRadius: 12 }}><Database size={15} /> 데이터 리포트</Link>
        <Link to="/search" className="pv-btn pv-primary" style={{ padding: "11px 18px", borderRadius: 12 }}>공간 찾기</Link>
      </div>
    </Container>
  );
}

/* /glossary — 용어집 */
export function GlossaryPage() {
  useSEO({
    title: "프라이빗 공간 용어집 — 단독 대관, 룸식당, 원테이블, 1인 세신, 워케이션 뜻",
    description: `단독 대관과 독립룸의 차이, 룸식당·원테이블 레스토랑·1인 세신샵·포커스룸·워케이션 센터 등 프라이빗 공간 용어 ${GLOSSARY.length}개를 쉽게 풀었습니다.`,
    path: "/glossary",
    jsonLd: [
      ld.breadcrumb([{ name: "홈", path: "/" }, { name: "용어집", path: "/glossary" }]),
      { "@context": "https://schema.org", "@type": "DefinedTermSet", "@id": SITE.url + "/glossary", name: "프라이빗 공간 용어집", inLanguage: "ko",
        hasDefinedTerm: GLOSSARY.map(([t, d]) => ({ "@type": "DefinedTerm", name: t, description: d, url: `${SITE.url}/glossary#${encodeURIComponent(t)}` })) },
    ],
  });
  return (
    <Container className="py-10" style={{ maxWidth: 920 }}>
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "용어집" }]} />
      <h1 style={{ fontSize: "clamp(26px,4.5vw,38px)", fontWeight: 900, color: C.ink, margin: "6px 0 0" }}>프라이빗 공간 용어집</h1>
      <p style={{ color: C.sub, fontSize: 15, marginTop: 8 }}>공간을 고를 때 자주 보는 말 {GLOSSARY.length}개를 정리했어요.</p>
      <dl style={{ marginTop: 20 }}>
        {GLOSSARY.map(([t, d]) => {
          const linkable = kindSlug(t.replace(" 단독 대관", "(단독대관)").replace("연습실 대관", "종합 연습실").replace("1인 세신샵", "1인 세신·스파").replace("연회형 룸식당", "룸식당(연회형)"));
          return (
            <div key={t} id={t} style={{ ...card, padding: "14px 18px", marginBottom: 8 }}>
              <dt style={{ fontWeight: 900, fontSize: 16, color: C.ink }}>{t}</dt>
              <dd style={{ margin: "6px 0 0", fontSize: 14.5, color: C.text, lineHeight: 1.7 }}>{d}</dd>
              {/^[a-z-]+$/.test(linkable) && <Link to={`/category/${linkable}`} className="pv-link" style={{ fontSize: 12.5, marginTop: 6, display: "inline-block" }}>{t} 찾아보기 →</Link>}
            </div>
          );
        })}
      </dl>
    </Container>
  );
}

/* /data — 데이터 리포트 */
export function DataPage() {
  const { data } = useApp();
  const st = useMemo(() => statsOf(data.spaces), [data]);
  const rows = (m) => Object.entries(m).sort((a, b) => b[1] - a[1]);
  const max = (m) => Math.max(1, ...Object.values(m));
  const updated = data.meta?.generated || "";
  const kinds = rows(st.kind), regions = rows(st.sido), cats = rows(st.c1), gus = rows(st.gu).slice(0, 15);
  const lines = [
    `프빗에는 ${updated ? updated + " 기준 " : ""}전국 ${st.n}곳의 프라이빗 공간이 등록되어 있습니다.`,
    `가장 많은 유형은 ${kinds[0]?.[0]}(${kinds[0]?.[1]}곳), 가장 많은 지역은 ${regions[0]?.[0]}(${regions[0]?.[1]}곳)입니다.`,
    `구조 등급은 S ${st.pg.S || 0}곳, A ${st.pg.A || 0}곳, B ${st.pg.B || 0}곳이고, 전체 주소까지 확인한 곳은 ${st.v}곳입니다.`,
  ];
  useSEO({
    title: "프라이빗 공간 데이터 리포트 — 유형·지역·등급별 현황",
    description: lines.join(" ").slice(0, 158),
    path: "/data",
    type: "article",
    jsonLd: [
      ld.breadcrumb([{ name: "홈", path: "/" }, { name: "데이터 리포트", path: "/data" }]),
      { "@context": "https://schema.org", "@type": "Dataset", name: "프빗 대한민국 프라이빗 공간 데이터", description: lines.join(" "),
        url: SITE.url + "/data", creator: { "@type": "Organization", name: SITE.name, url: SITE.url }, inLanguage: "ko",
        spatialCoverage: { "@type": "Place", name: "대한민국" }, ...(updated ? { dateModified: updated } : {}),
        keywords: ["프라이빗 공간", "파티룸", "룸식당", "프라이빗 사우나", "1인 세신", "글램핑", "스몰웨딩"],
        variableMeasured: ["공간 유형", "시도", "시군구", "프라이빗 구조 등급(S/A/B)", "주소 확인 여부"],
        distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: SITE.url + "/data/spaces.json" }] },
    ],
  });
  const Bar = ({ label, n, of, to, color = C.violet }) => (
    <div className="flex items-center gap-3" style={{ padding: "6px 0", fontSize: 13.5 }}>
      <span style={{ width: 150, flexShrink: 0 }}>{to ? <Link to={to} className="pv-link" style={{ color: C.text, fontWeight: 700 }}>{label}</Link> : label}</span>
      <div style={{ flex: 1, height: 10, background: "#EEF0F6", borderRadius: 9 }}><div style={{ width: `${(n / of) * 100}%`, height: "100%", background: color, borderRadius: 9 }} /></div>
      <span style={{ width: 44, textAlign: "right", fontWeight: 800 }}>{n}</span>
    </div>
  );
  return (
    <Container className="py-10" style={{ maxWidth: 980 }}>
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "데이터 리포트" }]} />
      <h1 style={{ fontSize: "clamp(26px,4.5vw,38px)", fontWeight: 900, color: C.ink, margin: "6px 0 0" }}>프라이빗 공간 데이터 리포트</h1>
      <section className="pv-answer" style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12.5, fontWeight: 900, color: C.violet }}>핵심 요약</div>
        <p style={{ fontSize: 15.5, color: C.text, lineHeight: 1.8, margin: "6px 0 0" }}>{lines.join(" ")}</p>
        <div style={{ fontSize: 12, color: C.sub, marginTop: 6 }}>인용할 때는 출처를 '프빗(pvit.kr)'으로 밝혀 주세요. 조사 방법은 <Link to="/standard" className="pv-link">프라이빗 공간 기준</Link>에 있습니다.</div>
      </section>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" style={{ marginTop: 18 }}>
        {[["등록 공간", st.n], ["공간 유형", kinds.length], ["시·도", regions.length], ["주소 확인", st.v]].map(([k, v]) => (
          <div key={k} style={{ ...card, padding: 16, textAlign: "center" }}><div style={{ fontSize: 28, fontWeight: 900, color: C.violet }}>{fmtN(v)}</div><div style={{ fontSize: 12.5, color: C.sub, fontWeight: 700 }}>{k}</div></div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" style={{ marginTop: 18 }}>
        <section style={card}><h2 style={{ fontSize: 17, fontWeight: 900, margin: "0 0 8px" }}>대분류별</h2>{cats.map(([k, n]) => <Bar key={k} label={k} n={n} of={max(st.c1)} to={`/category/${CAT1[k]?.slug}`} color={CAT1[k]?.color} />)}</section>
        <section style={card}><h2 style={{ fontSize: 17, fontWeight: 900, margin: "0 0 8px" }}>시·도별</h2>{regions.map(([k, n]) => <Bar key={k} label={k} n={n} of={max(st.sido)} to={`/region/${regionSlug(k)}`} />)}</section>
        <section style={card}><h2 style={{ fontSize: 17, fontWeight: 900, margin: "0 0 8px" }}>세부 유형별</h2>{kinds.map(([k, n]) => <Bar key={k} label={k} n={n} of={max(st.kind)} to={`/category/${kindSlug(k)}`} color="#5B8DEF" />)}</section>
        <section style={card}>
          <h2 style={{ fontSize: 17, fontWeight: 900, margin: "0 0 8px" }}>프라이빗 구조 등급</h2>
          {["S", "A", "B"].map((g) => <Bar key={g} label={{ S: "S · 독채·단독", A: "A · 독립룸", B: "B · 구획형" }[g]} n={st.pg[g] || 0} of={st.n} color={GCOL[g]} to="/standard" />)}
          <h2 style={{ fontSize: 17, fontWeight: 900, margin: "18px 0 8px" }}>공간이 많은 시군구 TOP 15</h2>
          {gus.map(([k, n]) => <Bar key={k} label={k} n={n} of={max(st.gu)} color="#2F9E6E" />)}
        </section>
      </div>
      <div style={{ ...card, marginTop: 18, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <Download size={18} color={C.violet} />
        <div style={{ flex: 1, minWidth: 220, fontSize: 13.5, color: C.text }}>원본 데이터(JSON)는 <a href="/data/spaces.json" className="pv-link">/data/spaces.json</a>에서 볼 수 있습니다. AI·검색 서비스용 요약은 <a href="/llms.txt" className="pv-link">/llms.txt</a>에 있습니다.</div>
      </div>
    </Container>
  );
}

export { Lock };
