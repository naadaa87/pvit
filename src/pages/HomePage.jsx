import React, { useState, useMemo, useEffect } from "react";
import { Search, MapPin, ChevronRight, ChevronLeft, ChevronDown, LayoutGrid, ArrowRight, Compass, Gift, Trophy } from "lucide-react";
import { photo as guidePhoto } from "./GuidePages.jsx";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { CAT1, regionSlug, fmtN } from "../lib/data.js";
import { useSEO, ld, SITE } from "../lib/seo.jsx";
import { Container, SectionHead, VerifyNotice, CATEGORY_ORDER, CategoryIcon } from "../components/ui.jsx";
import { SpaceCard } from "../components/SpaceCard.jsx";
import { GUIDES } from "../content/guides.js";
import { communityApi, ago } from "../lib/game.js";
import { BOARD_MAP } from "../content/game.js";
import { Stars } from "../components/game-ui.jsx";
import { AnswerBox } from "./LandingPages.jsx";
import { statsOf } from "../lib/insights.js";

const HOME_FAQ = [
      ["프빗(PVIT)은 어떤 서비스인가요?", "파티룸, 프라이빗 사우나, 룸식당, 1인 세신샵, 시네마룸, 글램핑, 스몰웨딩홀처럼 예약한 시간 동안 우리 일행만 쓰는 프라이빗 공간을 지역·목적별로 찾는 플랫폼입니다."],
      ["프라이빗 공간은 어떤 기준으로 고르나요?", "모르는 사람이 우리 공간에 들어올 수 있는지를 기준으로 독채·단독 대관(S), 독립룸(A), 구획·부스형(B) 등급을 매깁니다."],
      ["프빗에서 바로 예약할 수 있나요?", "공간마다 네이버지도·구글지도·공식 예약 채널로 연결합니다. 예약 요청을 받는 공간이라면 날짜와 인원을 선택해 호스트에게 문의할 수 있습니다."],
    ];

const PURPOSES = ["데이트", "생일", "가족모임", "상견례", "돌잔치", "키즈", "힐링", "브라이덜샤워", "워크숍", "1인 이용", "커플", "영화감상", "골프연습", "캠핑", "스몰웨딩", "면접"];

/* 홈 — 커뮤니티 최신 글·후기 (서버 연결 시) */
function CommunityTeaser() {
  const { data } = useApp();
  const [r, setR] = useState(null);
  useEffect(() => { communityApi.recent().then(setR); }, []);
  if (!r || !r.ok || (!r.posts.length && !r.reviews.length)) return null;
  return (
    <Container className="py-10">
      <SectionHead eyebrow="COMMUNITY" title="지금 커뮤니티에서는" action="커뮤니티 가기" to="/community" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: "6px 18px" }}>
          {r.posts.map((p) => (
            <Link key={p.id} to={`/community/post/${p.id}`} className="flex items-center gap-2" style={{ padding: "11px 0", borderBottom: `1px solid ${C.line}`, textDecoration: "none" }}>
              <span style={{ fontSize: 11, fontWeight: 620, color: C.violet, width: 54, flexShrink: 0 }}>{BOARD_MAP[p.board]?.name}</span>
              <span className="pv-clamp1" style={{ fontWeight: 540, fontSize: 14, color: C.ink, flex: 1 }}>{p.title}</span>
              <span style={{ fontSize: 11.5, color: C.sub, flexShrink: 0 }}>{ago(p.created)}</span>
            </Link>
          ))}
        </div>
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: "6px 18px" }}>
          {r.reviews.map((v) => (
            <Link key={v.id} to={`/space/${v.space_id}`} style={{ display: "block", padding: "11px 0", borderBottom: `1px solid ${C.line}`, textDecoration: "none" }}>
              <div className="flex items-center gap-2"><Stars value={v.rating} size={12} /><span style={{ fontWeight: 620, fontSize: 13.5, color: C.ink }}>{data.byId[v.space_id]?.n || v.space_id}</span></div>
              <div className="pv-clamp1" style={{ fontSize: 13, color: C.sub, marginTop: 3 }}>{v.body}</div>
            </Link>
          ))}
        </div>
      </div>
    </Container>
  );
}

export function HomePage() {
  const { data } = useApp();
  const { navigate } = useRoute();
  const [q, setQ] = useState("");
  const [sido, setSido] = useState("");
  const [c1, setC1] = useState("");

  useSEO({
    title: "",
    description: SITE.description,
    path: "/",
    jsonLd: [ld.org(), ld.website(), ld.faq(HOME_FAQ)],
  });

  const sidoList = useMemo(() => Object.keys(data.regionCount).sort((a, b) => data.regionCount[b] - data.regionCount[a]), [data]);
  const featured = useMemo(() => {
    const seen = new Set(); const out = [];
    for (const s of data.spaces) {
      if ((s.grade === "A" || s.grade === "B" || (s.v && s.pg !== "B")) && !seen.has(s.k)) { seen.add(s.k); out.push(s); }
      if (out.length >= 8) break;
    }
    for (const s of data.spaces) {
      if (out.length >= 8) break;
      if (s.s === "서울" && !seen.has(s.k)) { seen.add(s.k); out.push(s); }
    }
    for (const s of data.spaces) { if (out.length >= 8) break; if (!out.includes(s)) out.push(s); }
    return out;
  }, [data]);

  const go = () => navigate({ path: "/search", query: { q, sido, c1 } });
  const guides = GUIDES.slice(0, 3);

  const [slide, setSlide] = useState(0);
  const [region, setRegion] = useState("");
  const startX = React.useRef(null);
  const banners = [
    ["우리끼리만 쓰는", "프라이빗 공간", `전국 ${fmtN(data.total)}곳에서 오늘의 모임에 어울리는 공간을 찾아보세요.`],
    ["잠시 쉬어 가는", "둘만의 스파", "조용한 사우나와 스파에서 여유를 누려보세요."],
    ["별이 뜨면", "우리만의 캠핑장", "숲속 글램핑부터 친구들과 함께할 독채 펜션까지."],
  ];
  const move = (by) => setSlide(n => (n + by + banners.length) % banners.length);
  const [line1, line2, intro] = banners[slide];
  const current = region || sidoList[0];
  const choices = useMemo(() => {
    const picks = ["PVIT-30020", "PVIT-40003", "PVIT-20150", "PVIT-30001"].map(id => data.byId[id]);
    const pool = [...data.spaces.filter(s => s.host && s.img), ...picks, ...data.spaces.filter(s => s.img), ...featured];
    return [...new Set(pool.filter(Boolean))].slice(0, 4);
  }, [data, featured]);
  const nearby = useMemo(() => data.spaces.filter(s => s.s === current)
    .sort((a,b) => Number(!!b.img) - Number(!!a.img) || Number(choices.includes(a)) - Number(choices.includes(b))).slice(0,4), [data, current, choices]);
  const shortLabel = {"다이닝·쿠킹":"다이닝","키즈·패밀리":"키즈","아웃도어·캠핑":"캠핑·숙소"};

  return (
    <div className="pv-home">
      <section className="pv-hero" aria-label="추천 테마" aria-roledescription="슬라이드">
        <img key={slide} className={`pv-hero-photo scene-${slide}`} src={`/pvit/hero${slide}.webp`} alt="" />
        <Container className="pv-hero-inner">
          <div className="pv-hero-copy" aria-live="polite" onTouchStart={e => { startX.current = e.touches[0].clientX; }}
            onTouchEnd={e => { if (startX.current == null) return; const dx = e.changedTouches[0].clientX - startX.current;
              if (Math.abs(dx) > 65) move(dx < 0 ? 1 : -1); startX.current = null; }}>
            <div className="pv-eyeline" lang="en">Private space collection</div>
            <h1>{line1}<br />{line2}</h1>
            <p>{intro}</p>
          </div>
          <form className="pv-discover" role="search" aria-label="공간 검색" onSubmit={e => { e.preventDefault(); go(); }}>
            <label>
              <MapPin /><span className="sr-only">지역</span>
              <select id="home-sido" value={sido} onChange={e => setSido(e.target.value)}>
                <option value="">지역 선택</option>
                {sidoList.map(s => <option key={s} value={s}>{s} ({fmtN(data.regionCount[s])})</option>)}
              </select>
              <ChevronDown />
            </label>
            <label>
              <LayoutGrid /><span className="sr-only">카테고리</span>
              <select id="home-cat" value={c1} onChange={e => setC1(e.target.value)}>
                <option value="">공간 유형</option>
                {data.cat1List.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <ChevronDown />
            </label>
            <input type="search" aria-label="검색어" id="home-q" placeholder="공간명, 동네, 이용 목적" value={q} onChange={e => setQ(e.target.value)} />
            <button type="submit" className="pv-btn pv-primary" aria-label="검색"><Search size={21} /><span>검색</span></button>
          </form>
          <div className="pv-hero-controls">
            <span><b>0{slide + 1}</b><i style={{ "--position": slide }} />0{banners.length}</span>
            <button onClick={() => move(-1)} aria-label="이전 배너"><ChevronLeft /></button>
            <button onClick={() => move(1)} aria-label="다음 배너"><ChevronRight /></button>
          </div>
        </Container>
      </section>
      <Container>
        <nav className="pv-categories" aria-label="공간 유형별로 찾기">
          {CATEGORY_ORDER.map(name => (
            <Link key={name} to={`/category/${CAT1[name].slug}`} title={`${name} · ${fmtN(data.catCount[name] || 0)}곳`}>
              <CategoryIcon name={name} size={42} /><span>{shortLabel[name] || name}</span>
            </Link>
          ))}
        </nav>
        <section className="pv-picks">
          <SectionHead title="프빗이 고른 공간" to="/search" action="전체보기" />
          <div className="pv-grid-four pv-scroll">
            {choices.map(s => <SpaceCard key={s.id} space={s} />)}
          </div>
        </section>
        <section className="pv-block">
          <SectionHead title="테마별 공간" />
          <div className="pv-grid-four pv-themes">
            {[
              ["둘만의 영화관", "데이트", 1, "영화·게임"],
              ["한 팀만을 위한 식탁", "기념일", 2, "다이닝·쿠킹"],
              ["물소리만 들리는 오후", "휴식", 0, "스파·웰니스"],
              ["모닥불 앞에서 하룻밤", "주말 여행", 3, "아웃도어·캠핑"],
            ].map(([title, theme, art, category]) => (
              <Link key={title} to="/search" query={{ c1: category }}>
                <img loading="lazy" src={`/pvit/editorial${art}.webp`} alt="" />
                <span>{theme}</span><h3>{title}</h3>
              </Link>
            ))}
          </div>
          <div className="pv-purpose">{PURPOSES.map(t => <Link key={t} to="/search" query={{ tag: t }} className="pv-chip">{t}</Link>)}</div>
        </section>
        <section className="pv-block">
          <SectionHead title="지역별로 둘러보기" action="전체보기" to="/search" />
          <div className="pv-regions">
            {sidoList.slice(0, 7).map(s => <button key={s} aria-pressed={current === s} onClick={() => setRegion(s)}>{s}</button>)}
          </div>
          <div className="pv-grid-four pv-scroll">
            {nearby.map(s => <SpaceCard key={s.id} space={s} compact />)}
          </div>
          {current && <Link to={`/region/${regionSlug(current)}`} className="pv-all-region">{current} 공간 {fmtN(data.regionCount[current])}곳 보기 <ChevronRight size={16} /></Link>}
        </section>
        <Link to="/hotdeal" className="pv-deal-line">
          <div><div className="pv-eyeline" lang="en">Private offers</div>
            <h2>비어 있는 시간에 만나는 특별한 요금</h2><p>인증 호스트가 올린 평일 낮과 당일 예약 할인을 확인해 보세요.</p>
          </div>
          <span>핫딜 보기 <ArrowRight size={19} /></span>
        </Link>
        <section className="pv-block">
          <SectionHead title="공간 가이드" to="/guide" action="전체보기" />
          <div className="pv-grid-three pv-scroll">
            {guides.map(g => <Link key={g.slug} className="pv-home-article" to={`/guide/${g.slug}`}>
              <div><img src={guidePhoto(g)} alt="" loading="lazy" /></div>
              <small>{g.section}　·　{g.readMin}분 읽기</small>
              <h3>{g.title.split(" — ")[0]}</h3><p className="pv-clamp2">{g.description}</p>
            </Link>)}
          </div>
        </section>
        <section className="pv-block">
          <SectionHead title="유형별 대표 공간" action="공간 찾기" to="/search" />
          <div className="pv-feature-list">{featured.map(s => <SpaceCard key={s.id} space={s} row />)}</div>
          <VerifyNotice compact />
        </section>
      </Container>
      <CommunityTeaser />
      <Container>
        <section className="pv-block">
          <SectionHead title="프빗 놀이터" action="전체보기" to="/play" />
          <div className="pv-grid-three pv-play-links">
            {[
              ["/play", Gift, "출석하고 룰렛 돌리기", "매일 출석 10P, 룰렛은 최대 100P"],
              ["/play/test", Compass, "프라이빗 취향 테스트", "일곱 가지 질문으로 알아보는 공간 취향"],
              ["/play/worldcup", Trophy, "공간 월드컵", "16개 공간 중 가장 끌리는 곳은 어디인가요?"],
            ].map(([to, I, title, desc]) => <Link key={to} to={to}><I /><div><h3>{title}</h3><p>{desc}</p></div><ChevronRight /></Link>)}
          </div>
        </section>
        <section className="pv-block pv-home-info">
          <div>
            <AnswerBox title="프빗 한눈에" lines={homeLines(data)} updated={data.meta?.generated} />
            <div className="pv-info-links"><Link to="/standard">프라이빗 공간 기준</Link><Link to="/data">데이터 리포트</Link><Link to="/glossary">용어집</Link></div>
          </div>
          <div>
            <SectionHead title="자주 묻는 질문" action="전체보기" to="/faq" />
            {HOME_FAQ.map(([q, a]) => <details key={q}><summary>{q}<ChevronDown size={18} /></summary><p>{a}</p></details>)}
          </div>
        </section>
        <section className="pv-join">
          <div><h2>프빗에 공간을 소개하세요</h2><p>한 팀씩 예약받는 공간이라면 무료로 등록하고, 예약 요청과 문의를 한곳에서 관리하세요.</p></div>
          <div><Link className="pv-btn pv-ghost" to="/host">입점 안내</Link><Link className="pv-btn pv-primary" to="/host/apply">공간 등록 <ArrowRight size={16} /></Link></div>
        </section>
      </Container>
    </div>
  );
}

function homeLines(data) {
  const st = statsOf(data.spaces);
  const top = (m, n) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k}(${v}곳)`).join(", ");
  return [
    `프빗(PVIT)은 예약한 시간 동안 우리 일행만 쓰는 프라이빗 공간을 모은 플랫폼입니다.`,
    `현재 전국 ${st.n}곳, ${Object.keys(st.kind).length}개 유형이 등록되어 있고, 많은 유형은 ${top(st.kind, 3)}입니다.`,
    `지역은 ${top(st.sido, 3)} 순으로 많습니다.`,
    `모든 공간에 독채·단독(S)·독립룸(A)·구획형(B) 프라이빗 등급을 표시합니다.`,
  ];
}
