import React, { useState, useMemo, useEffect, useRef } from "react";
import { Search, SlidersHorizontal, List, Map as MapIcon, ChevronDown, MapPin, Info, BadgeCheck, RotateCcw, LayoutGrid, X } from "lucide-react";
import { useRoute, buildUrl } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { CONFIG, filterSpaces, fmtN } from "../lib/data.js";
import { useSEO, ld } from "../lib/seo.jsx";
import { Container, VerifyNotice, Empty, Modal } from "../components/ui.jsx";
import { SpaceCard } from "../components/SpaceCard.jsx";
import { track, trackClick } from "../lib/track.js";

// 일러스트 위의 링크는 실제 좌표와 무관하다. 작은 화면에서도 12개를 빠짐없이 선택할 수 있도록 배치한다.
function FauxMap({ items }) {
  return (
    <div className="pv-explore-map">
      <p><Info size={16} />위치는 예시입니다. 핀을 누르면 네이버지도에서 실제 위치를 확인할 수 있어요.</p>
      <div className="pv-explore-pins">
        {items.slice(0, 12).map(s => (
          <a key={s.id} onClick={() => trackClick("naver", s.id)} href={s.naver} target="_blank" rel="noopener noreferrer nofollow">
            <MapPin size={15} /><span>{s.n}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

const tips = {
  "파티·모임": [9, "늦은 시간의 소음 규정과 인원 추가 비용을 확인하세요."],
  "다이닝·쿠킹": [2, "룸 이용료와 최소 주문 금액을 따로 물어보세요."],
  "스파·웰니스": [0, "샤워실과 탈의실도 단독으로 쓰는지 확인해 보세요."],
  "영화·게임": [1, "스크린 크기와 이용할 수 있는 스트리밍 서비스를 살펴보세요."],
  "아웃도어·캠핑": [3, "숙소와 바비큐장을 일행끼리만 쓸 수 있는지 확인하세요."],
  "키즈·패밀리": [4, "물놀이 전 수심과 보호자 입수 조건을 확인하세요."],
  "운동·스포츠": [5, "운동 장비와 탈의실, 샤워 시설을 확인하세요."],
  "업무·스터디": [6, "좌석 배치와 방음, 화면 연결 방법을 확인하세요."],
  "행사·웨딩": [7, "동시에 열리는 행사와 하객 동선을 살펴보세요."],
  "취미·연습": [8, "음향 장비와 이용 가능한 시간대를 확인해 보세요."],
};

const grades = [["S", "S 독채·단독"], ["A", "A 독립룸"], ["B", "B 구획형"]];
const defaults = { q: "", c1: "", c3: "", sido: "", gu: "", price: "", tag: "", pg: "", grade: "", sort: "기본" };

function FilterSelect({ label, options, value, onChange, icon: Icon, disabled, all = true }) {
  const choice = options.find(option => (Array.isArray(option) ? option[0] : option) === value);
  return (
    <label className={`pv-explore-select${value && all ? " selected" : ""}`}>
      {Icon && <Icon size={18} aria-hidden />}
      <span>{(Array.isArray(choice) ? choice[1] : choice) || label}</span>
      <ChevronDown size={15} aria-hidden />
      <select aria-label={label} disabled={disabled} value={value} onChange={e => onChange(e.target.value)}>
        {all && <option value="">전체 · {label}</option>}
        {options.map(opt => {
          const [key, text] = Array.isArray(opt) ? opt : [opt, opt];
          return <option key={key} value={key}>{text}</option>;
        })}
      </select>
    </label>
  );
}

/* 원래 정렬을 보전하면서 사진이 없는 공간은 간결한 목록으로 표시한다. */
export function Results({ items }) {
  const groups = [];
  for (const space of items) {
    const row = !space.img;
    if (groups[groups.length - 1]?.row !== row) groups.push({ row, spaces: [] });
    groups[groups.length - 1].spaces.push(space);
  }
  const layout = groups.length > 4 ? [{ row: true, spaces: items }] : groups;
  return layout.map(({ row, spaces }) => (
    <div key={spaces[0].id} className={`pv-explore-results ${row ? "is-list" : "is-grid"}`}>
      {spaces.map(s => <SpaceCard key={s.id} space={s} compact row={row} />)}
    </div>
  ));
}

/* 검색 페이지 — 필터 상태를 URL 쿼리와 동기화해 공유·북마크·검색엔진 색인이 가능하다. */
export function SearchPage({ fixed = {} }) {
  const { data } = useApp();
  const { query, navigate } = useRoute();
  const [f, setF] = useState({ ...defaults, ...query, ...fixed });
  const [view, setView] = useState("list");
  const [limit, setLimit] = useState(CONFIG.PAGE_SIZE);
  const [mobileFilter, setMobileFilter] = useState(false);
  const resultHead = useRef(null);
  const embedded = Object.keys(fixed).length > 0;

  useEffect(() => {
    setF({ ...defaults, ...query, ...fixed });
    setLimit(CONFIG.PAGE_SIZE);
  }, [JSON.stringify(query), JSON.stringify(fixed)]);

  const update = (nx) => {
    setF(nx);
    setLimit(CONFIG.PAGE_SIZE);
    if (!embedded) {
      const { sort, ...rest } = nx;
      navigate(buildUrl("/search", { ...rest, ...(sort !== "기본" ? { sort } : {}) }), { replace: true, keepScroll: true });
    }
  };
  const set = (k, v) => update({ ...f, [k]: v, ...(k === "c1" ? { c3: "" } : {}), ...(k === "sido" ? { gu: "" } : {}) });
  const reset = () => update({ ...defaults, ...fixed });
  const kindsInC1 = f.c1 ? data.kinds.filter((k) => k.c1 === f.c1) : data.kinds;
  const priceList = [...new Set(data.kinds.map((k) => k.price))];
  const tagList = [...new Set(data.kinds.flatMap((k) => k.tags))];
  const results = useMemo(() => filterSpaces(data, f), [data, f]);

  // 검색어 기록: 입력이 1.5초 멈추면 (검색어, 결과 수) 한 번
  const lastQ = useRef("");
  useEffect(() => {
    const term = (f.q || "").trim();
    if (term.length < 2 || term === lastQ.current) return;
    const t = setTimeout(() => { lastQ.current = term; track("search", { label: term.slice(0, 60), value: results.length }); }, 1500);
    return () => clearTimeout(t);
  }, [f.q, results.length]);

  const titleBits = [f.sido, f.gu, f.c3 || f.c1, f.tag && `#${f.tag}`, f.q && `'${f.q}'`].filter(Boolean);
  useSEO({
    skip: embedded,
    title: titleBits.length ? `${titleBits.join(" ")} 프라이빗 공간 검색` : "프라이빗 공간 찾기",
    description: titleBits.length
      ? `${titleBits.join(" ")} 조건의 프라이빗 공간 ${fmtN(results.length)}곳. 지도·전화·예약 링크로 바로 연결됩니다.`
      : `전국 ${fmtN(data.total)}곳의 프라이빗 공간을 지역·카테고리·금액대·이용 목적으로 검색하세요.`,
    path: "/search",
    noindex: Object.keys(query).length > 0,
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "공간찾기", path: "/search" }])],
  });

  const select = (key, label, options, props) => (
    <FilterSelect label={label} options={options} value={f[key]} onChange={value => set(key, value)} {...props} />
  );
  const primary = (
    <>
      {!fixed.sido && select("sido", "지역 선택", Object.keys(data.regionIndex).sort(), { icon: MapPin })}
      {!fixed.c1 && select("c1", "공간 유형", data.cat1List, { icon: LayoutGrid })}
    </>
  );
  const filters = (
    <>
      {select("gu", "시·군·구", Array.isArray(data.regionIndex[f.sido]) ? data.regionIndex[f.sido] : [], { disabled: !f.sido })}
      {!fixed.c3 && select("c3", "세부 유형", kindsInC1.map(k => k.c3))}
      {select("pg", "이용 범위", grades)}
      {select("tag", "이용 목적", tagList)}
      {select("price", "금액대", priceList)}
      <button type="button" aria-pressed={!!f.grade} onClick={() => set("grade", f.grade ? "" : "1")}><BadgeCheck size={17} />주소 확인·인증 공간만</button>
    </>
  );
  const resetButton = <button type="button" className="pv-explore-reset" onClick={reset}><RotateCcw size={15} />초기화</button>;
  const active = ["gu", "c3", "pg", "tag", "price", "grade"].filter(key => !fixed[key] && f[key]);
  const tip = Object.prototype.hasOwnProperty.call(tips, f.c1) ? tips[f.c1] : null;
  const Heading = embedded ? "h2" : "h1";

  return (
    <Container className="pv-explore">
      <div className="pv-explore-head">
        <Heading>공간 찾기</Heading>
        <form role="search" className="pv-explore-bar" onSubmit={e => {
          e.preventDefault();
          resultHead.current?.focus({ preventScroll: true });
          resultHead.current?.scrollIntoView({ block: "start" });
        }}>
          <div className="pv-explore-primary">{primary}</div>
          <div className="pv-explore-term">
            <input type="search" placeholder="공간명, 동네, 이용 목적" value={f.q} onChange={e => set("q", e.target.value)} aria-label="검색어" />
            <button className="pv-btn pv-primary" type="submit" aria-label="검색"><Search size={20} /><span>검색</span></button>
          </div>
        </form>
      </div>
      <div className="pv-explore-filterline">
        <div className="pv-explore-filters">{filters}</div>
        <button type="button" className="pv-explore-open" aria-label="필터 열기" aria-expanded={mobileFilter} onClick={() => setMobileFilter(true)}>
          <SlidersHorizontal size={17} />필터{active.length > 0 && <b>{active.length}</b>}
        </button>
        {resetButton}
        <a href="/standard" className="pv-explore-standard">프라이빗 등급 기준</a>
      </div>
      {active.length > 0 && (
        <div className="pv-explore-active">
          {active.map(key => {
            const title = key === "grade" ? "주소 확인·인증" : key === "pg" ? grades.find(([g]) => g === f.pg)?.[1] || f.pg : f[key];
            return <button key={key} onClick={() => set(key, "")} aria-label={title + " 필터 해제"}>{title}<X size={14} /></button>;
          })}
        </div>
      )}
      <div className="pv-explore-summary" tabIndex={-1} ref={resultHead}>
        <div role="status">{f.c3 || f.c1 || "검색 결과"} <strong>{fmtN(results.length)}곳</strong> <small>/ 전체 {fmtN(data.total)}곳</small></div>
        <div className="pv-explore-views">
          {select("sort", "정렬", ["기본", "인증순", "이름순", "지역순"], { all: false })}
          {[[ "list", List ], [ "map", MapIcon ]].map(([v, Icon]) => (
            <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} aria-label={v === "list" ? "목록 보기" : "지도 보기"}>
              <Icon size={18} />
            </button>
          ))}
        </div>
      </div>
      {results.length > 0 && !embedded && (
        <div className="pv-explore-tip">
          <img src={tip ? `/pvit/editorial${tip[0]}.webp` : "/pvit/hero0.webp"} alt="" />
          <div><strong>예약 전에 확인하세요</strong><p>{tip?.[1] || "한 팀이 공간 전체를 쓰는지, 일행만을 위한 독립된 방이 있는지 살펴보세요."}</p></div>
        </div>
      )}
      {results.length === 0 ? (
        <Empty icon={Search} title="조건에 맞는 공간이 없어요" desc="필터를 조금 넓혀서 다시 찾아보세요." action="필터 초기화" to="/search" />
      ) : view === "map" ? (
        <FauxMap items={results} />
      ) : (
        <>
          <Results items={results.slice(0, limit)} />
          {limit < results.length && (
            <div className="pv-explore-more">
              <button type="button" className="pv-btn pv-ghost" onClick={() => setLimit(l => l + CONFIG.PAGE_SIZE)}>
                더 보기 ({fmtN(results.length - limit)}개 남음) <ChevronDown size={16} />
              </button>
            </div>
          )}
        </>
      )}
      <div className="pv-explore-notice"><VerifyNotice compact /></div>
      <Modal open={mobileFilter} onClose={() => setMobileFilter(false)} title="검색 필터">
        <div className="pv-explore-sheet">
          <div className="pv-explore-filters">{primary}{filters}</div>
          <div className="pv-explore-sheet-foot">
            {resetButton}
            <button className="pv-btn pv-primary" onClick={() => setMobileFilter(false)}>{fmtN(results.length)}곳 보기</button>
          </div>
        </div>
      </Modal>
    </Container>
  );
}
