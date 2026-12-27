import React, { useEffect, useState } from "react";
import { Clock, ChevronRight, ArrowRight } from "lucide-react";
import { Link } from "../lib/router.jsx";
import { useSEO, ld } from "../lib/seo.jsx";
import { Container, Breadcrumb, SectionHead } from "../components/ui.jsx";
import { GUIDES, GUIDE_SECTIONS, guideBySlug } from "../content/guides.js";
import { gameApi } from "../lib/game.js";
import { NotFoundPage } from "./StaticPages.jsx";

// Article art follows permanent slugs, independent of dates and sort order.
const guideArt = {
  "what-is-private-space": "editorial11",
  "how-to-choose-party-room": "editorial9",
  "private-sauna-guide": "hero1",
  "sesin-spa-first-visit": "editorial0",
  "private-cinema-room-date": "editorial1",
  "kids-water-room-checklist": "editorial4",
  "focus-room-solo-office": "editorial6",
  "private-golf-gym": "editorial5",
  "private-kitchen-cooking-class": "editorial9",
  "small-group-venue-bridal-shower": "editorial7",
  "room-restaurant-private-dining": "editorial2",
  "detached-house-pool-villa": "editorial10",
  "seoul-private-space-by-area": "hero0",
  "host-private-space-business-basics": "editorial6",
};
export const photo = (g) => `/pvit/${guideArt[g.slug] || "editorial11"}.webp`;

function Byline({ guide, withDate }) {
  return (
    <div className="ed-meta">
      <span className="ed-label">{guide.section}</span>
      {withDate && <time dateTime={guide.date}>{guide.date}</time>}
      <span className="inline-flex items-center gap-1"><Clock size={13} />{guide.readMin}분 읽기</span>
    </div>
  );
}

/* /guide — 가이드 허브 (콘텐츠 SEO 허브) */
export function GuideIndexPage() {
  const [sec, setSec] = useState("전체");
  const list = sec === "전체" ? GUIDES : GUIDES.filter((g) => g.section === sec);
  useSEO({
    title: "프라이빗 공간 가이드 — 고르는 법, 예약 전 체크리스트, 지역별 정리",
    description: "파티룸, 프라이빗 사우나, 1인 세신, 시네마룸, 키즈 워터룸, 포커스룸까지. 프라이빗 공간을 고르고 예약하기 전에 알아두면 좋은 것들을 유형별로 정리한 가이드입니다.",
    path: "/guide",
    jsonLd: [
      ld.breadcrumb([{ name: "홈", path: "/" }, { name: "가이드", path: "/guide" }]),
      ld.itemList("프라이빗 공간 가이드", GUIDES.map((g) => ({ name: g.title, path: `/guide/${g.slug}` }))),
    ],
  });
  return (
    <Container className="ed-index">
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "가이드" }]} />
      <div className="ed-heading">
        <h1>공간 가이드</h1>
        <p>함께 갈 사람과 모임의 목적에 따라 달라지는 공간 선택 기준과 예약 팁을 담았습니다.</p>
      </div>
      <nav aria-label="가이드 주제" className="ed-tabs">
        {["전체", ...GUIDE_SECTIONS].map((t) => (
          <button key={t} aria-pressed={sec === t} onClick={() => setSec(t)}>{t}</button>
        ))}
      </nav>
      <div className="ed-grid">
        {list.map((g, i) => (
          <Link key={g.slug} to={`/guide/${g.slug}`} className={i === 0 ? "ed-tile ed-lead" : "ed-tile"}>
            <div className="ed-art">
              <img src={photo(g)} alt="" loading={i === 0 ? "eager" : "lazy"} />
            </div>
            <div className="ed-copy">
              <Byline guide={g} />
              <h2>{g.title}</h2>
              <p className={i === 0 ? "" : "pv-clamp2"}>{g.description}</p>
              {i === 0 && <span className="ed-read">가이드 읽기 <ArrowRight size={16} /></span>}
            </div>
          </Link>
        ))}
      </div>
    </Container>
  );
}

/* /guide/:slug — 가이드 본문 */
export function GuideArticlePage({ slug }) {
  const g = guideBySlug(slug);
  if (!g) return <NotFoundPage />;
  const related = GUIDES.filter((x) => x.slug !== g.slug && x.section === g.section).slice(0, 3);
  const more = related.length ? related : GUIDES.filter((x) => x.slug !== g.slug).slice(0, 3);
  useSEO({
    title: g.title,
    description: g.description,
    path: `/guide/${g.slug}`,
    type: "article",
    jsonLd: [
      ld.breadcrumb([{ name: "홈", path: "/" }, { name: "가이드", path: "/guide" }, { name: g.title, path: `/guide/${g.slug}` }]),
      ld.article({ title: g.title, description: g.description, path: `/guide/${g.slug}`, date: g.date, section: g.section }),
    ],
  });
  // 15초 이상 읽으면 가이드 읽기 포인트
  useEffect(() => { const t = setTimeout(() => gameApi.act("guide", g.slug), 15000); return () => clearTimeout(t); }, [g.slug]);
  return (
    <Container className="ed-article">
      <article>
        <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "가이드", to: "/guide" }, { name: g.section }]} />
        <Byline guide={g} withDate />
        <h1>{g.title}</h1>
        <p className="ed-deck">{g.description}</p>
        <img className="ed-cover" src={photo(g)} alt="" />
        <div className="pv-prose" dangerouslySetInnerHTML={{ __html: g.body }} />
        <div className="flex flex-wrap gap-2 mt-8">
          {g.keywords.map((k) => <Link key={k} to="/search" query={{ q: k.split(" ")[0] }} className="pv-chip">#{k}</Link>)}
        </div>
        <div className="ed-cta">
          <div><h2>조건에 맞는 공간 찾기</h2><p>지역과 이용 목적을 정하고 위치와 예약 방법을 확인해 보세요.</p></div>
          <Link to="/search" className="pv-btn pv-primary">공간 찾기 <ArrowRight size={16} /></Link>
        </div>
      </article>
      <section className="ed-related">
        <SectionHead title="함께 읽으면 좋은 글" action="가이드 전체" to="/guide" />
        {more.map((x) => (
          <Link key={x.slug} to={`/guide/${x.slug}`} className="ed-row">
            <img src={photo(x)} alt="" loading="lazy" />
            <div><Byline guide={x} /><h3>{x.title}</h3></div>
            <ChevronRight aria-hidden size={18} />
          </Link>
        ))}
      </section>
    </Container>
  );
}
