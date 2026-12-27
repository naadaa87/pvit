import React, { useState, useEffect } from "react";
import { Building2, ArrowRight, Check, ChevronDown, ChevronUp, ShieldCheck, LayoutDashboard, Megaphone, BookOpen, Mail } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { useSEO, ld } from "../lib/seo.jsx";
import { Container, SectionHead, Breadcrumb, Field } from "../components/ui.jsx";
import { HOST_BENEFITS, HOST_PROCESS, HOST_PLANS, PRIVACY_CHECKS } from "../content/host.js";
import { FAQ_HOST } from "../content/faq.js";
import { postApi, makeRef } from "../lib/store.js";

export function HostLandingPage() {
  const { query } = useRoute();
  const { notify, member } = useApp();
  const [open, setOpen] = useState(null);
  const [ad, setAd] = useState({ name: "", contact: "", space: "", interest: "입점·등록 문의", memo: "" });
  const [adDone, setAdDone] = useState(false);

  useSEO({
    title: "호스트 입점 안내 — 프라이빗 공간 무료 등록, 호스트 인증, 호스트 센터",
    description: "파티룸·사우나·시네마룸·키친·키즈룸·포커스룸을 운영하신다면 프빗에 무료로 입점하세요. 입점 절차(등록→문의 방법 선택→바로 노출→운영), 요금 구조, 호스트 센터 기능, 광고·제휴 문의를 안내합니다.",
    path: "/host",
    jsonLd: [
      ld.breadcrumb([{ name: "홈", path: "/" }, { name: "호스트 입점", path: "/host" }]),
      ld.howto("프빗 호스트 입점 절차", HOST_PROCESS),
      ld.faq(FAQ_HOST),
    ],
  });

  useEffect(() => { if (query.section === "ads") setTimeout(() => document.getElementById("ads")?.scrollIntoView({ behavior: "smooth" }), 80); }, [query.section]);

  const submitAd = async () => {
    if (!ad.name || !ad.contact) { notify("담당자명과 연락처를 입력해 주세요"); return; }
    const payload = { ref: makeRef("AD"), ...ad, createdAt: new Date().toISOString() };
    const r = await postApi("/api/contact", { type: "ads", ...payload });
    if (!r.ok) { notify(r.error); return; }
    setAdDone(true);
  };

  return (
    <div className="pv-host-landing">
      <section className="pv-host-hero">
        <img src="/pvit/hero1.webp" alt="" fetchpriority="high" />
        <Container>
          <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "호스트 입점" }]} />
          <div className="pv-host-kicker">PVIT FOR HOSTS</div>
          <h1>한 팀을 위한 공간,<br />프빗에 소개하세요</h1>
          <p>공간 사진과 요금, 문의 방법을 등록하면<br />1분 안에 지역과 유형별 검색에 노출됩니다.</p>
          <div className="pv-host-actions">
            <Link to="/host/apply" className="pv-btn pv-primary">무료로 공간 등록하기 <ArrowRight size={17} /></Link>
            <Link to="/host/center" className="pv-btn pv-host-secondary"><LayoutDashboard size={17} /> {member?.host ? "호스트 센터" : "이미 등록하셨나요?"}</Link>
          </div>
        </Container>
      </section>

      <Container className="pv-host-section pv-host-criteria">
        <SectionHead eyebrow="PRIVACY" title="프빗의 프라이빗 기준" sub="네 가지 필수 기준을 충족하면 입점할 수 있습니다. 칸막이석과 개방형 좌석은 제외됩니다." />
        <ul>
          {PRIVACY_CHECKS.map(({ id, label, required }) => (
            <li key={id}>
              <Check size={18} color={required ? C.violet : C.sub} />
              <span>{label}{!required && <small> (선택)</small>}</span>
            </li>
          ))}
        </ul>
      </Container>

      <Container className="pv-host-section pv-host-benefits">
        <img src="/pvit/editorial2.webp" loading="lazy" alt="" />
        <div>
          <SectionHead eyebrow="WHY PVIT" title="프빗 입점 혜택" />
          {HOST_BENEFITS.map((b) => (
            <div className="pv-host-benefit" key={b.title}>
              <h3>{b.title}</h3>
              <p>{b.desc}</p>
            </div>
          ))}
        </div>
      </Container>

      <section className="pv-host-band">
        <Container className="pv-host-section">
          <SectionHead eyebrow="PROCESS" title="공간 등록부터 운영까지" sub="기본 정보와 사진이 준비되면 바로 시작할 수 있습니다." />
          <ol className="pv-host-process">
            {HOST_PROCESS.map(([t, d], i) => (
              <li key={t}>
                <span>0{i + 1}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <Container className="pv-host-section">
        <SectionHead eyebrow="HOST CENTER" title="휴대폰으로 관리하는 호스트 센터" />
        <div className="pv-host-features">
          {[
            [LayoutDashboard, "할 일 먼저 보기", "답할 예약 요청과 채울 정보를 첫 화면에"],
            [Building2, "공간 정보 수정", "사진·요금·소개를 고치면 바로 반영"],
            [ShieldCheck, "예약 확정", "확정하면 고객에게 보낼 문자까지 자동 작성"],
            [Megaphone, "핫딜", "비는 시간을 할인가로 채우기"],
          ].map(([I, t, d]) => (
            <Link key={t} to="/host/center">
              <I size={25} strokeWidth={1.5} />
              <h3>{t} <ArrowRight size={16} /></h3>
              <p>{d}</p>
            </Link>
          ))}
        </div>
      </Container>

      <section className="pv-host-band">
        <Container className="pv-host-section">
          <SectionHead eyebrow="PLAN" title="입점 요금" sub="기본 입점은 무료입니다. 유료 상품은 준비되면 입점 호스트에게 먼저 안내합니다." />
          <div className="pv-host-plans">
            {HOST_PLANS.map((p) => (
              <div key={p.name} className={p.highlight ? "pv-host-basic" : ""}>
                <h3>{p.name}</h3>
                <strong>{p.price}</strong>
                <small>{p.note}</small>
                <ul>
                  {p.items.map((it) => <li key={it}><Check size={16} />{it}</li>)}
                </ul>
                {p.highlight ? (
                  <Link to="/host/apply" className="pv-btn pv-primary">{p.cta}</Link>
                ) : (
                  <a href="#ads" className="pv-btn pv-ghost">{p.cta}</a>
                )}
              </div>
            ))}
          </div>
        </Container>
      </section>

      <Container className="pv-host-section">
        <div className="pv-host-help">
          <div>
            <SectionHead eyebrow="FAQ" title="호스트가 자주 묻는 질문" />
            {FAQ_HOST.map(([q, a], i) => (
              <div key={i} className="pv-host-question">
                <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                  <span>{q}</span>
                  {open === i ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                {open === i && <p>{a}</p>}
              </div>
            ))}
            <Link to="/host/guide" className="pv-link flex items-center gap-2 mt-6"><BookOpen size={16} /> 호스트 운영 가이드 읽기 <ArrowRight size={15} /></Link>
          </div>
          <div id="ads">
            <SectionHead eyebrow="CONTACT" title="문의하기" sub="공간 등록, 호스트 센터 이용, 광고·제휴 관련 문의를 남겨주세요." />
            <div className="pv-host-inquiry">
              {adDone ? (
                <div style={{ textAlign: "center", padding: "20px 0" }} className="pv-up">
                  <Mail size={30} color={C.green} style={{ margin: "0 auto 10px" }} />
                  <div style={{ fontWeight: 620, fontSize: 17, color: C.ink }}>문의가 접수됐어요</div>
                  <div style={{ fontSize: 14, color: C.sub, marginTop: 6 }}>영업일 기준 2일 안에 연락드립니다.</div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="담당자명" required><input className="pv-input" aria-label="담당자명" aria-required="true" value={ad.name} onChange={(e) => setAd({ ...ad, name: e.target.value })} /></Field>
                  <Field label="연락처 또는 이메일" required><input className="pv-input" aria-label="연락처 또는 이메일" aria-required="true" value={ad.contact} onChange={(e) => setAd({ ...ad, contact: e.target.value })} /></Field>
                  <Field label="공간·회사명" full><input className="pv-input" aria-label="공간·회사명" value={ad.space} onChange={(e) => setAd({ ...ad, space: e.target.value })} /></Field>
                  <Field label="문의 종류" full>
                    <select className="pv-select" aria-label="문의 종류" value={ad.interest} onChange={(e) => setAd({ ...ad, interest: e.target.value })}>
                      {["입점·등록 문의", "호스트 센터 이용 문의", "노출 부스트", "프빗 인증 프로그램", "광고·제휴", "기타"].map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </Field>
                  <Field label="문의 내용" full><textarea className="pv-textarea" rows={3} aria-label="문의 내용" value={ad.memo} onChange={(e) => setAd({ ...ad, memo: e.target.value })} placeholder="자유롭게 적어주세요" /></Field>
                  <button className="pv-btn pv-primary sm:col-span-2" style={{ padding: 13, borderRadius: 8, fontSize: 14.5 }} onClick={submitAd}>문의 보내기 <ArrowRight size={15} /></button>
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
