import React, { useState, useEffect } from "react";
import { Search, MapPin, CalendarDays, ArrowRight, ChevronDown, ChevronUp, Home } from "lucide-react";
import { Link } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { CAT1, fmtN } from "../lib/data.js";
import { useSEO, ld } from "../lib/seo.jsx";
import { Container, Logo, SectionHead, Breadcrumb, SpaceImg, CategoryIcon, CATEGORY_ORDER } from "../components/ui.jsx";
import { FAQ_CUSTOMER, FAQ_HOST } from "../content/faq.js";
import { TERMS, PRIVACY, COMPANY } from "../content/legal.js";

/* ---------- 핫딜: 승인된 호스트가 올린 할인 ---------- */
export function HotDealPage() {
  const { data, member } = useApp();
  const [deals, setDeals] = useState(null);
  useSEO({
    title: "프라이빗 공간 핫딜 — 비는 시간을 할인가로",
    description: "평일 낮·당일 예약 할인. 호스트 인증을 마친 프라이빗 공간의 할인만 모아 보여드립니다.",
    path: "/hotdeal",
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "핫딜", path: "/hotdeal" }])],
  });
  useEffect(() => { fetch("/api/deals").then((r) => r.json()).then((r) => setDeals(r.deals || [])).catch(() => setDeals([])); }, []);
  const list = (deals || []).map((d) => ({ ...d, s: data.byId[d.space] })).filter((d) => d.s);
  const won = (n) => Number(n).toLocaleString("ko-KR") + "원";
  return (
    <Container className="ed-index">
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "핫딜" }]} />
      <div className="ed-heading">
        <h1>프라이빗 공간 핫딜</h1>
        <p>평일 낮이나 당일 예약에 적용되는 할인을 모았습니다. 공간마다 이용 가능한 시간과 조건을 확인해 주세요.</p>
      </div>
      {list.length > 0 ? (
        <div className="ed-deals">
          {list.map((d) => (
            <Link key={d.id} to={`/space/${d.space}`} className="ed-tile">
              <SpaceImg space={d.s} small className="ed-art" />
              <div className="ed-copy">
                <div className="ed-label">{d.title}</div>
                <h2>{d.s.n}</h2>
                <p>{d.s.s} {d.s.g} · {d.s.kind.c3}</p>
                <div className="ed-deal-price">
                  <strong>{Math.round((1 - d.sale / d.original) * 100)}%</strong>
                  <b>{won(d.sale)}</b>
                  <s>{won(d.original)}</s>
                </div>
                {d.cond && <p>{d.cond}</p>}
                <div className="ed-meta">{d.date_from} ~ {d.date_to}</div>
              </div>
            </Link>
          ))}
        </div>
      ) : deals ? (
        <div className="ed-empty-deals">
          <img src="/pvit/editorial2.webp" alt="" />
          <div>
            <h2>현재 진행 중인 핫딜이 없습니다.</h2>
            <p>새로운 할인 소식은 이곳에 올라옵니다.</p>
            <Link to="/search" className="pv-btn pv-primary">공간 둘러보기 <ArrowRight size={16} /></Link>
          </div>
        </div>
      ) : (
        <div className="ed-deals" role="status" aria-label="핫딜 불러오는 중">
          {[1, 2, 3].map((key) => <div className="ed-art pv-skel" key={key} />)}
        </div>
      )}
      <div className="ed-help">
        공간을 운영하시나요? <Link to={member?.host ? "/host/center" : "/host"} query={member?.host ? { tab: "deals" } : undefined} className="pv-link">핫딜 올리는 법 보기</Link>
      </div>
    </Container>
  );
}

/* ---------- 소개 ---------- */
export function AboutPage() {
  const { data } = useApp();
  useSEO({
    title: "PVIT 프빗 소개 — 우리끼리 쓰는 모든 프라이빗 공간",
    description: "프빗은 파티룸, 프라이빗 사우나, 룸식당, 1인 세신샵, 글램핑, 스몰웨딩홀처럼 남들과 섞이지 않는 공간만 모아 보여주는 프라이빗 공간 종합 플랫폼입니다. 브랜드 의미와 이용 방법을 소개합니다.",
    path: "/about",
    jsonLd: [ld.org(), ld.breadcrumb([{ name: "홈", path: "/" }, { name: "PVIT 소개", path: "/about" }])],
  });
  return (
    <Container className="ed-index ed-about">
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "프빗 소개" }]} />
      <div className="ed-brand">
        <div>
          <Logo size={22} />
          <h1>우리끼리 쓰는<br />모든 공간</h1>
          <p>온전히 일행에게 집중할 수 있는 곳.<br />프빗은 그런 공간을 한자리에 모읍니다.</p>
        </div>
        <img src="/pvit/editorial11.webp" alt="" />
      </div>
      <section className="ed-story">
        <div>
          <span className="ed-label">Private Visit · Private Place · Private It</span>
          <h2>왜 프빗을 만들었나요?</h2>
        </div>
        <div>
          <p>가족끼리 쓸 수 있는 사우나를 찾을 때도, 오랜만에 만난 친구들과 식사할 방을 찾을 때도 같은 질문을 하게 됩니다. “그 시간에 저희만 쓸 수 있나요?”</p>
          <p>프빗에서는 독채를 통째로 빌리는지, 독립된 방을 쓰는지, 칸막이로 나눈 공간인지 먼저 살펴볼 수 있습니다. 예약 시간에 다른 사람이 드나드는지, 샤워실과 화장실은 어디에 있는지도 함께 확인해 보세요.</p>
        </div>
      </section>
      <section className="ed-about-block">
        <SectionHead title="프빗 이용 방법" />
        <ol>
          {[
            [Search, "모임에 맞는 공간 찾기", "원하는 지역과 공간 유형을 고르고, 인원과 이용 목적에 맞춰 후보를 좁혀 보세요."],
            [MapPin, "위치와 시설 확인하기", "네이버지도나 구글 지도에서 동선과 사진, 연락처, 현재 영업 여부를 확인하세요."],
            [CalendarDays, "예약 방법 살펴보기", "예약 요청이 열려 있는 공간은 프빗에서 호스트에게 요청을 보내세요. 그 외 공간은 상세 화면의 공식 채널을 이용하세요."],
          ].map(([Icon, title, desc]) => (
            <li key={title}>
              <Icon size={26} strokeWidth={1.6} aria-hidden />
              <h3>{title}</h3>
              <p>{desc}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="ed-about-block">
        <SectionHead title={`${Object.keys(data.catCount).length}개 카테고리 · ${fmtN(data.total)}개 공간`} />
        <div className="ed-categories">
          {CATEGORY_ORDER.map((name) => (
            <Link key={name} to={`/category/${CAT1[name].slug}`}>
              <CategoryIcon name={name} size={36} />
              <div>
                <h3>{name} <span>{fmtN(data.catCount[name])}곳</span></h3>
                <p>{CAT1[name].blurb}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <div className="ed-cta">
        <h2>오늘, 우리만의 공간</h2>
        <Link to="/search" className="pv-btn pv-primary">지금 공간 찾아보기 <ArrowRight size={16} /></Link>
      </div>
    </Container>
  );
}

/* ---------- FAQ ---------- */
function Accordion({ items }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="ed-faq">
      {items.map(([q, a], i) => (
        <div key={q}>
          <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
            <span>{q}</span>
            {open === i ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
          {open === i && <div className="pv-up">{a}</div>}
        </div>
      ))}
    </div>
  );
}

export function FaqPage() {
  useSEO({
    title: "자주 묻는 질문 — 프빗 이용·예약·검증 등급, 호스트 입점·노출·정산",
    description: "프빗은 어떤 서비스인지, 예약·결제는 어떻게 하는지, '정보 확인 중' 표시의 뜻, 호스트 입점 비용·노출·핫딜·정산까지 자주 묻는 질문을 모았습니다.",
    path: "/faq",
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "FAQ", path: "/faq" }]), ld.faq([...FAQ_CUSTOMER, ...FAQ_HOST])],
  });
  return (
    <Container className="ed-reference">
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "자주 묻는 질문" }]} />
      <h1>자주 묻는 질문</h1>
      <h2 className="ed-subhead">공간 찾기와 예약</h2>
      <Accordion items={FAQ_CUSTOMER} />
      <h2 className="ed-subhead">호스트 입점과 운영</h2>
      <Accordion items={FAQ_HOST} />
      <div className="ed-help">찾는 답이 없다면 <Link to="/host" query={{ section: "ads" }} className="pv-link">문의하기</Link>로 남겨 주세요.</div>
    </Container>
  );
}

/* ---------- 약관 / 개인정보 ---------- */
export function LegalPage({ kind }) {
  const isTerms = kind === "terms";
  useSEO({
    title: isTerms ? "이용약관" : "개인정보처리방침",
    description: isTerms ? "프빗 서비스 이용약관" : "프빗 개인정보처리방침 — 수집 항목, 목적, 보유 기간, 이용자의 권리",
    path: isTerms ? "/terms" : "/privacy",
    noindex: true,
  });
  return (
    <Container className="ed-article ed-legal">
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: isTerms ? "이용약관" : "개인정보처리방침" }]} />
      <h1>{isTerms ? "이용약관" : "개인정보처리방침"}</h1>
      <div className="ed-meta">시행일 {COMPANY.updated}{COMPANY.corp && ` · ${COMPANY.corp}`}</div>
      <div className="pv-prose" dangerouslySetInnerHTML={{ __html: isTerms ? TERMS : PRIVACY }} />
    </Container>
  );
}

/* ---------- 404 ---------- */
export function NotFoundPage() {
  useSEO({ title: "페이지를 찾을 수 없어요", description: "요청하신 페이지가 없습니다.", path: "/404", noindex: true });
  return (
    <Container className="ed-index ed-missing">
      <div className="ed-label">404</div>
      <h1>페이지를 찾을 수 없습니다</h1>
      <p>주소가 바뀌었거나 삭제된 공간일 수 있습니다.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link to="/" className="pv-btn pv-ghost"><Home size={16} /> 홈으로</Link>
        <Link to="/search" className="pv-btn pv-primary"><Search size={16} /> 공간 찾기</Link>
      </div>
    </Container>
  );
}
