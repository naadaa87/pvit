import React, { useMemo, useState, useEffect } from "react";
import { Download, Search, ChevronDown, ChevronUp, Table2, LineChart as LineIcon, Info, Save, ExternalLink } from "lucide-react";
import { C } from "../../styles/tokens.js";
import { useApp } from "../../lib/app-context.jsx";
import { adminApi } from "../../lib/member.js";
import { CAT1 } from "../../lib/data.js";
import { LineChart, Columns, BarList, Funnel, Stat, Meter, fmt, V } from "../../components/charts.jsx";
import { useReport } from "./useReport.js";
import { pageName, landingName, guideTitle, SOURCE, DEVICE, CLICK, KIND, STATUS, WEEKDAY, regionName, KPI_DEFS, TARGET_FIELDS } from "./labels.js";

/* ---------- 공용 조각 ---------- */
function Card({ title, sub, action, children, style }) {
  return (
    <section style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 18, padding: "16px 18px", minWidth: 0, ...style }}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3" style={{ marginBottom: 12 }}>
          <div>
            {title && <h2 style={{ fontSize: 15.5, fontWeight: 900, color: C.ink, margin: 0 }}>{title}</h2>}
            {sub && <div style={{ fontSize: 12, color: C.sub, marginTop: 3 }}>{sub}</div>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
const Group = ({ label, children, cols = "grid-cols-2 md:grid-cols-3 xl:grid-cols-6" }) => (
  <div style={{ marginBottom: 16 }}>
    <div style={{ fontSize: 12.5, fontWeight: 800, color: C.sub, margin: "0 0 8px 2px" }}>{label}</div>
    <div className={`grid ${cols} gap-3`}>{children}</div>
  </div>
);
function State({ loading, error, data, children }) {
  if (error && !data) return <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, padding: 20, color: C.coral, fontWeight: 700 }}>{error}</div>;
  if (!data) return <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[...Array(8)].map((_, i) => <div key={i} className="pv-skel" style={{ height: 96 }} />)}</div>;
  return <div style={{ opacity: loading ? 0.55 : 1, transition: "opacity .2s" }}>{error && <div style={{ color: C.coral, fontSize: 13, marginBottom: 8 }}>{error}</div>}{children}</div>;
}
function NoData({ show }) {
  if (!show) return null;
  return (
    <div style={{ display: "flex", gap: 10, background: C.violetSoft, borderRadius: 14, padding: "12px 16px", marginBottom: 16, fontSize: 13.5, color: "#4B3CC8", lineHeight: 1.6 }}>
      <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
      <span>이 기간에는 아직 수집된 방문 기록이 없어요. 수집은 배포와 함께 시작됐고, 방문이 생기면 몇 초 안에 반영됩니다. 관리자로 로그인한 이 브라우저의 방문은 통계에서 빠집니다.</span>
    </div>
  );
}

/* 정렬되는 표 */
function Table({ columns, rows, initialSort, empty = "아직 데이터가 없어요", maxRows }) {
  const [sort, setSort] = useState(initialSort || null);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    const get = col?.sortValue || ((r) => r[sort.key]);
    return [...rows].sort((a, b) => {
      const x = get(a), y = get(b);
      if (typeof x === "string" || typeof y === "string") return String(x ?? "").localeCompare(String(y ?? ""), "ko") * sort.dir;
      return ((x ?? 0) - (y ?? 0)) * sort.dir;
    });
  }, [rows, sort, columns]);
  const list = maxRows ? sorted.slice(0, maxRows) : sorted;
  if (!rows.length) return <div style={{ fontSize: 13, color: C.sub, padding: "14px 0" }}>{empty}</div>;
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="pv-table" style={{ fontVariantNumeric: "tabular-nums" }}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} style={{ textAlign: c.align || "left", cursor: c.sort === false ? "default" : "pointer", userSelect: "none", whiteSpace: "nowrap" }}
                onClick={() => c.sort !== false && setSort((s) => ({ key: c.key, dir: s?.key === c.key ? -s.dir : -1 }))}>
                {c.label}{sort?.key === c.key ? (sort.dir < 0 ? " ↓" : " ↑") : ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((r, i) => (
            <tr key={r._key ?? i}>
              {columns.map((c) => <td key={c.key} style={{ textAlign: c.align || "left", whiteSpace: c.wrap ? "normal" : "nowrap", maxWidth: c.max, overflow: "hidden", textOverflow: "ellipsis" }}>{c.render ? c.render(r, i) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function downloadCsv(name, header, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = "﻿" + [header.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const DlBtn = ({ onClick, href, label = "CSV" }) => {
  const st = { padding: "6px 11px", borderRadius: 9, fontSize: 12.5 };
  return href
    ? <a href={href} className="pv-btn pv-ghost" style={st}><Download size={13} /> {label}</a>
    : <button className="pv-btn pv-ghost" style={st} onClick={onClick}><Download size={13} /> {label}</button>;
};

/* 추이 그래프 + 표 보기 전환 */
function Trend({ trend, metrics, initial }) {
  const [m, setM] = useState(initial || metrics[0][0]);
  const [asTable, setAsTable] = useState(false);
  const cur = metrics.find((x) => x[0] === m) || metrics[0];
  return (
    <Card title="일별 추이" sub="한 번에 한 지표씩 봅니다 (단위가 다른 지표를 한 그래프에 겹치지 않음)"
      action={<button className="pv-btn pv-ghost" style={{ padding: "6px 11px", borderRadius: 9, fontSize: 12.5 }} onClick={() => setAsTable(!asTable)}>{asTable ? <><LineIcon size={13} /> 그래프</> : <><Table2 size={13} /> 표로 보기</>}</button>}>
      <div className="flex flex-wrap gap-1.5" style={{ marginBottom: 12 }}>
        {metrics.map(([k, label]) => <button key={k} className={`pv-chip ${m === k ? "on" : ""}`} style={{ padding: "5px 11px", fontSize: 12.5 }} onClick={() => setM(k)}>{label}</button>)}
      </div>
      {asTable ? (
        <Table columns={[{ key: "day", label: "날짜" }, ...metrics.map(([k, label]) => ({ key: k, label, align: "right", render: (r) => fmt.n(r[k]) }))]} rows={[...trend].reverse().map((r) => ({ ...r, _key: r.day }))} />
      ) : (
        <LineChart data={trend.map((d) => ({ x: d.day, y: d[m] || 0 }))} name={cur[1]} />
      )}
    </Card>
  );
}

/* =========================================================
   1. KPI 대시보드
   ========================================================= */
export function DashboardTab({ from, to, data, go }) {
  const { data: r, loading, error } = useReport("overview", { from, to });
  return (
    <State loading={loading} error={error} data={r}>
      {r && <Dashboard r={r} data={data} go={go} />}
    </State>
  );
}

function Dashboard({ r, data, go }) {
  const c = r.current, p = r.previous;
  const space = (id) => data.byId[id];
  const clickRows = Object.entries(c.clicksBy || {}).map(([k, v]) => ({ key: k, label: CLICK[k] || k, value: v })).sort((a, b) => b.value - a.value);
  const t = r.targets || {};
  const m = r.month;
  const meters = [
    ["uv", "방문자", m.uv, fmt.n], ["signups", "신규 회원", m.newMembers, fmt.n], ["contactClicks", "연락 클릭", m.contactClicks, fmt.n],
    ["bookingRequests", "예약 요청", m.bookingRequests, fmt.n], ["hostApplies", "입점 신청", m.hostApplies, fmt.n],
    ["conversionRate", "전환율", m.conversionRate * 100, (v) => fmt.num1(v) + "%"],
  ].filter(([k]) => t[k]);

  return (
    <>
      <NoData show={c.pv === 0} />
      <Group label="방문">
        <Stat label="방문자 수 (UV)" value={c.uv} prev={p.uv} sub={`신규 ${fmt.n(c.newVisitors)}명`} />
        <Stat label="방문 수 (세션)" value={c.sessions} prev={p.sessions} />
        <Stat label="페이지뷰" value={c.pv} prev={p.pv} />
        <Stat label="방문당 페이지" value={c.pagesPerSession} prev={p.pagesPerSession} display={fmt.num1(c.pagesPerSession)} />
        <Stat label="평균 체류시간" value={c.avgSession} prev={p.avgSession} display={fmt.dur(c.avgSession)} sub={`페이지당 ${fmt.dur(c.avgDwell)}`} />
        <Stat label="이탈률" value={c.bounceRate} prev={p.bounceRate} display={fmt.pct(c.bounceRate)} goodUp={false} />
      </Group>
      <Group label="참여·전환">
        <Stat label="공간 상세 조회" value={c.spaceViews} prev={p.spaceViews} sub={`공간 ${fmt.n(c.spacesViewed)}곳`} />
        <Stat label="연락 클릭" value={c.contactClicks} prev={p.contactClicks} sub="지도·전화·예약" />
        <Stat label="전환율" value={c.conversionRate} prev={p.conversionRate} display={fmt.pct(c.conversionRate)} sub={`${fmt.n(c.convertedSessions)}회 방문`} />
        <Stat label="찜(좋아요) 순증" value={c.likes} prev={p.likes} />
        <Stat label="검색" value={c.searches} prev={p.searches} />
        <Stat label="예약 요청" value={c.bookingRequests} prev={p.bookingRequests} />
      </Group>
      <Group label="성장·운영" cols="grid-cols-2 md:grid-cols-4">
        <Stat label="신규 회원" value={c.newMembers} prev={p.newMembers} />
        <Stat label="누적 회원" value={c.totalMembers} sub={`소식 수신 동의 ${fmt.n(c.marketingMembers)}명`} />
        <Stat label="입점 신청" value={c.hostApplies} prev={p.hostApplies} />
        <Stat label="문의·핫딜·수정 접수" value={c.inquiries} prev={p.inquiries} />
      </Group>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3" style={{ marginBottom: 12 }}>
        <div className="xl:col-span-2">
          <Trend trend={r.trend} metrics={[["uv", "방문자"], ["pv", "페이지뷰"], ["sessions", "방문 수"], ["spaceViews", "공간 조회"], ["clicks", "연락 클릭"], ["likes", "찜"], ["signups", "신규 회원"], ["bookings", "예약 요청"], ["applies", "입점 신청"]]} />
        </div>
        <Card title="전환 퍼널" sub="방문(세션) 기준 — 각 단계를 한 번이라도 한 방문 수">
          <Funnel steps={[
            { label: "방문", value: r.funnel.sessions },
            { label: "공간 상세 조회", value: r.funnel.spaceView },
            { label: "연락 클릭", value: r.funnel.contact, hint: "네이버·구글 지도, 전화, 예약, 홈페이지" },
            { label: "예약 요청", value: r.funnel.booking },
          ]} />
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <Card title="인기 공간 TOP 5" sub="상세 조회 수" action={<button className="pv-link" style={{ fontSize: 12.5 }} onClick={() => go({ tab: "spaces" })}>전체</button>}>
          <BarList rows={r.top.spaces.map((x) => ({ key: x.ref, label: space(x.ref)?.n || x.ref, sub: space(x.ref) ? `${space(x.ref).s} ${space(x.ref).g}` : "", value: x.n, href: `/space/${x.ref}`, external: true }))} />
        </Card>
        <Card title="인기 가이드 TOP 5" sub="조회 수" action={<button className="pv-link" style={{ fontSize: 12.5 }} onClick={() => go({ tab: "content" })}>전체</button>}>
          <BarList rows={r.top.guides.map((x) => ({ key: x.ref, label: guideTitle(x.ref), value: x.n, href: `/guide/${x.ref}`, external: true }))} />
        </Card>
        <Card title="많이 찾은 검색어" sub="검색 횟수" action={<button className="pv-link" style={{ fontSize: 12.5 }} onClick={() => go({ tab: "content" })}>전체</button>}>
          <BarList rows={r.top.searches.map((x) => ({ key: x.label, label: x.label, value: x.n }))} />
        </Card>
        <Card title="연락 클릭 유형" sub="어떤 버튼을 눌렀나">
          <BarList rows={clickRows} />
        </Card>
      </div>

      <Card title={`이번 달 목표 (${r.month.from.slice(5).replace("-", "/")} ~ ${r.month.to.slice(5).replace("-", "/")})`} style={{ marginTop: 12 }}
        action={<button className="pv-link" style={{ fontSize: 12.5 }} onClick={() => go({ tab: "kpi" })}>목표 설정</button>}>
        {meters.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-4">
            {meters.map(([k, label, val, f]) => <Meter key={k} label={label} value={val} target={t[k]} display={f(val)} targetDisplay={k === "conversionRate" ? t[k] + "%" : fmt.n(t[k])} />)}
          </div>
        ) : <div style={{ fontSize: 13, color: C.sub }}>아직 목표가 없어요. 'KPI 정의·목표'에서 월간 목표를 정하면 여기서 달성률을 봅니다.</div>}
      </Card>
    </>
  );
}

/* =========================================================
   2. 방문·유입
   ========================================================= */
export function TrafficTab({ from, to, data }) {
  const { data: r, loading, error } = useReport("traffic", { from, to });
  return (
    <State loading={loading} error={error} data={r}>
      {r && (() => {
        const v = r.visitors;
        const hours = Array.from({ length: 24 }, (_, h) => ({ label: `${h}시`, short: h % 3 === 0 ? String(h) : "", value: r.hours.find((x) => x.k === h)?.n || 0 }));
        const wds = [1, 2, 3, 4, 5, 6, 0].map((d) => ({ label: WEEKDAY[d] + "요일", short: WEEKDAY[d], value: r.weekdays.find((x) => x.k === d)?.n || 0 }));
        const totalSrc = r.sources.reduce((a, b) => a + b.n, 0);
        const totalDev = r.devices.reduce((a, b) => a + b.n, 0);
        return (
          <>
            <NoData show={!r.pages.length} />
            <Group label="방문자" cols="grid-cols-2 md:grid-cols-4">
              <Stat label="방문자 수" value={v.uv} />
              <Stat label="처음 온 방문자" value={v.fresh} sub={fmt.pct(v.uv ? v.fresh / v.uv : 0) + " · 신규"} />
              <Stat label="다시 온 방문자" value={Math.max(v.uv - v.fresh, 0)} sub={fmt.pct(v.uv ? (v.uv - v.fresh) / v.uv : 0) + " · 재방문"} />
              <Stat label="로그인한 회원 방문자" value={v.memberVisitors} />
            </Group>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3" style={{ marginBottom: 12 }}>
              <Card title="유입 경로" sub="방문(세션)이 어디서 시작됐나">
                <BarList rows={r.sources.map((x) => ({ key: x.k, label: SOURCE[x.k] || x.k, value: x.n, extra: fmt.pct(totalSrc ? x.n / totalSrc : 0, 0) }))} />
              </Card>
              <Card title="유입 사이트 TOP" sub="이전 페이지 주소의 사이트">
                <BarList rows={r.referrers.map((x) => ({ key: x.k, label: x.k, value: x.n }))} />
              </Card>
              <Card title="시간대별 페이지뷰" sub="한국 시간">
                <Columns data={hours} name="페이지뷰" />
              </Card>
              <Card title="요일별 페이지뷰">
                <Columns data={wds} name="페이지뷰" />
              </Card>
              <Card title="기기">
                <BarList rows={r.devices.map((x) => ({ key: x.k, label: DEVICE[x.k] || x.k, value: x.n, extra: fmt.pct(totalDev ? x.n / totalDev : 0, 0) }))} />
              </Card>
              <Card title="접속 지역" sub="시·도 수준 (Cloudflare 추정)">
                <BarList rows={r.regions.map((x) => ({ key: x.k, label: regionName(x.k), value: x.n }))} limit={10} />
              </Card>
            </div>
            <Card title="페이지별 방문" sub="평균 체류 = 그 페이지를 실제로 보고 있던 시간 · 스크롤 = 얼마나 아래까지 읽었나"
              action={<DlBtn onClick={() => downloadCsv(`pvit-pages-${from}_${to}.csv`, ["페이지", "주소", "페이지뷰", "방문자", "평균 체류(초)", "평균 스크롤(%)"], r.pages.map((x) => [pageName(x.path, x.ptype, x.ref, data), x.path, x.pv, x.uv, Math.round(x.dwell / 1000), x.scroll]))} />}
              style={{ marginBottom: 12 }}>
              <Table rows={r.pages.map((x) => ({ ...x, _key: x.path }))} initialSort={{ key: "pv", dir: -1 }} columns={[
                { key: "name", label: "페이지", sortValue: (x) => pageName(x.path, x.ptype, x.ref, data), max: 340, render: (x) => <a href={x.path} target="_blank" rel="noreferrer" style={{ color: C.text, textDecoration: "none", fontWeight: 700 }}>{pageName(x.path, x.ptype, x.ref, data)}</a> },
                { key: "pv", label: "페이지뷰", align: "right", render: (x) => fmt.n(x.pv) },
                { key: "uv", label: "방문자", align: "right", render: (x) => fmt.n(x.uv) },
                { key: "dwell", label: "평균 체류", align: "right", render: (x) => fmt.dur(x.dwell) },
                { key: "scroll", label: "평균 스크롤", align: "right", render: (x) => (x.scroll ? x.scroll + "%" : "-") },
              ]} />
            </Card>
            <Card title="첫 페이지(진입) 별 이탈률" sub="방문이 시작된 페이지와, 그 페이지만 보고 나간 비율">
              <Table rows={r.entries.map((x) => ({ ...x, rate: x.entries ? x.bounces / x.entries : 0, _key: x.path }))} initialSort={{ key: "entries", dir: -1 }} columns={[
                { key: "path", label: "진입 페이지", max: 380, render: (x) => <span style={{ fontWeight: 700 }}>{pageName(x.path, guessType(x.path), x.path.split("/")[2], data)}</span> },
                { key: "entries", label: "진입 수", align: "right", render: (x) => fmt.n(x.entries) },
                { key: "rate", label: "이탈률", align: "right", render: (x) => fmt.pct(x.rate) },
              ]} />
            </Card>
          </>
        );
      })()}
    </State>
  );
}
function guessType(path) {
  const [a, b] = path.split("/").filter(Boolean);
  if (!a) return "home";
  if (a === "space") return "space";
  if (a === "guide") return b ? "guide" : "guides";
  if (a === "community") return b ? "post" : "community";
  if (a === "host") return { apply: "host_apply", center: "host_center", guide: "host_guide" }[b] || "host";
  return { search: "search", category: "category", region: "region", hotdeal: "hotdeal", about: "about", faq: "faq" }[a] || "other";
}

/* =========================================================
   3. 공간(지점) 성과
   ========================================================= */
export function SpacesTab({ from, to, data }) {
  const { data: r, loading, error } = useReport("spaces", { from, to });
  const [term, setTerm] = useState("");
  const [cat, setCat] = useState("");
  const rows = useMemo(() => {
    if (!r) return [];
    return r.rows.map((x) => {
      const s = data.byId[x.ref];
      const contact = x.naver + x.google + x.tel + x.reserve + x.web;
      return { ...x, _key: x.ref, name: s?.n || x.ref, c1: s?.kind.c1 || "-", c3: s?.kind.c3 || "-", where: s ? `${s.s} ${s.g}` : "-", sido: s?.s || "-", grade: s?.grade, contact, likesNet: x.likes - x.unlikes, conv: x.viewSessions ? x.convSessions / x.viewSessions : null };
    }).filter((x) => (!cat || x.c1 === cat) && (!term || x.name.includes(term) || x.where.includes(term)));
  }, [r, data, term, cat]);
  const sum = (k) => rows.reduce((a, b) => a + (b[k] || 0), 0);
  const byCat = Object.entries(rows.reduce((m, x) => ((m[x.c1] = (m[x.c1] || 0) + x.views), m), {})).sort((a, b) => b[1] - a[1]);
  const bySido = Object.entries(rows.reduce((m, x) => ((m[x.sido] = (m[x.sido] || 0) + x.views), m), {})).sort((a, b) => b[1] - a[1]);
  const csv = () => downloadCsv(`pvit-spaces-${from}_${to}.csv`,
    ["공간 ID", "공간명", "대분류", "유형", "지역", "조회", "순방문", "좋아요(기간)", "좋아요(누적)", "네이버지도", "구글지도", "전화", "예약 페이지", "홈페이지·SNS", "예약 요청", "전환율(%)"],
    rows.map((x) => [x.ref, x.name, x.c1, x.c3, x.where, x.views, x.uv, x.likesNet, x.likesTotal, x.naver, x.google, x.tel, x.reserve, x.web, x.bookings, x.conv === null ? "" : Math.round(x.conv * 1000) / 10]));
  return (
    <State loading={loading} error={error} data={r}>
      {r && (
        <>
          <NoData show={!r.rows.length} />
          <Group label="공간 성과 요약" cols="grid-cols-2 md:grid-cols-5">
            <Stat label="조회된 공간" value={rows.filter((x) => x.views > 0).length} sub={`전체 ${fmt.n(data.total)}곳 중`} />
            <Stat label="상세 조회" value={sum("views")} />
            <Stat label="연락 클릭" value={sum("contact")} />
            <Stat label="찜 순증" value={sum("likesNet")} />
            <Stat label="예약 요청" value={sum("bookings")} />
          </Group>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3" style={{ marginBottom: 12 }}>
            <Card title="카테고리별 조회"><BarList rows={byCat.map(([k, v]) => ({ key: k, label: k, value: v }))} /></Card>
            <Card title="지역별 조회"><BarList rows={bySido.map(([k, v]) => ({ key: k, label: k, value: v }))} limit={10} /></Card>
          </div>
          <Card title="공간(지점)별 성과" sub="열 제목을 누르면 정렬 · 전환율 = 상세 페이지를 본 방문 중 연락 클릭이나 예약 요청까지 한 방문의 비율" action={<DlBtn onClick={csv} />}>
            <div className="flex flex-wrap gap-2" style={{ marginBottom: 12 }}>
              <div style={{ position: "relative" }}>
                <Search size={14} color={C.sub} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
                <input className="pv-input" style={{ padding: "7px 10px 7px 30px", fontSize: 13, width: 220 }} placeholder="공간명·지역 검색" value={term} onChange={(e) => setTerm(e.target.value)} />
              </div>
              <select className="pv-select" style={{ padding: "7px 10px", fontSize: 13, width: 160 }} value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="">카테고리 전체</option>
                {Object.keys(CAT1).map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <Table rows={rows} initialSort={{ key: "views", dir: -1 }} columns={[
              { key: "rank", label: "#", sort: false, render: (_, i) => <span style={{ color: C.sub }}>{i + 1}</span> },
              { key: "name", label: "공간", max: 260, render: (x) => <a href={`/space/${x.ref}`} target="_blank" rel="noreferrer" style={{ color: C.text, fontWeight: 800, textDecoration: "none" }}>{x.name}</a> },
              { key: "c3", label: "유형" },
              { key: "where", label: "지역" },
              { key: "views", label: "조회", align: "right", render: (x) => fmt.n(x.views) },
              { key: "uv", label: "순방문", align: "right", render: (x) => fmt.n(x.uv) },
              { key: "likesNet", label: "좋아요", align: "right", render: (x) => <span title={`누적 ${x.likesTotal}`}>{fmt.n(x.likesNet)} <span style={{ color: C.sub }}>/ {fmt.n(x.likesTotal)}</span></span> },
              { key: "naver", label: "네이버", align: "right" },
              { key: "google", label: "구글", align: "right" },
              { key: "tel", label: "전화", align: "right" },
              { key: "reserve", label: "예약이동", align: "right" },
              { key: "bookings", label: "예약요청", align: "right" },
              { key: "conv", label: "전환율", align: "right", render: (x) => (x.conv === null ? <span style={{ color: C.sub }}>-</span> : fmt.pct(x.conv)) },
            ]} />
            <div style={{ fontSize: 11.5, color: C.sub, marginTop: 8 }}>좋아요: 기간 순증 / 누적. 조회는 없고 클릭만 있는 공간은 목록 카드에서 바로 연락한 경우입니다.</div>
          </Card>
        </>
      )}
    </State>
  );
}

/* =========================================================
   4. 콘텐츠·검색
   ========================================================= */
export function ContentTab({ from, to }) {
  const { data: r, loading, error } = useReport("content", { from, to });
  return (
    <State loading={loading} error={error} data={r}>
      {r && (
        <>
          <Card title="가이드별 성과" sub="완독률 = 글의 90% 이상까지 스크롤한 방문 비율" style={{ marginBottom: 12 }}>
            <Table rows={r.guides.map((g) => ({ ...g, _key: g.ref, title: guideTitle(g.ref) }))} initialSort={{ key: "pv", dir: -1 }} columns={[
              { key: "title", label: "가이드", max: 420, render: (g) => <a href={`/guide/${g.ref}`} target="_blank" rel="noreferrer" style={{ color: C.text, fontWeight: 700, textDecoration: "none" }}>{g.title}</a> },
              { key: "pv", label: "조회", align: "right", render: (g) => fmt.n(g.pv) },
              { key: "uv", label: "방문자", align: "right", render: (g) => fmt.n(g.uv) },
              { key: "dwell", label: "평균 체류", align: "right", render: (g) => fmt.dur(g.dwell) },
              { key: "scroll", label: "평균 스크롤", align: "right", render: (g) => (g.scroll ? g.scroll + "%" : "-") },
              { key: "readRate", label: "완독률", align: "right", render: (g) => fmt.pct(g.readRate, 0) },
            ]} empty="아직 가이드 조회 기록이 없어요" />
          </Card>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <Card title="많이 찾은 검색어" sub="공간찾기 검색창 · 결과 수는 평균">
              <Table rows={r.searches.map((s) => ({ ...s, _key: s.q }))} initialSort={{ key: "n", dir: -1 }} maxRows={30} columns={[
                { key: "q", label: "검색어", max: 220 },
                { key: "n", label: "횟수", align: "right", render: (s) => fmt.n(s.n) },
                { key: "results", label: "평균 결과", align: "right", render: (s) => fmt.n(s.results) + "건" },
              ]} empty="아직 검색 기록이 없어요" />
            </Card>
            <Card title="결과가 없었던 검색어" sub="이 검색어로 찾을 수 있는 공간·지역을 데이터에 추가하면 바로 성과로 이어집니다">
              <BarList rows={r.zeroSearches.map((s) => ({ key: s.q, label: s.q, value: s.n }))} empty="결과 없는 검색이 아직 없어요" />
            </Card>
            <Card title="카테고리·지역·기타 페이지 조회" style={{ gridColumn: "1 / -1" }}>
              <BarList rows={r.landings.map((l) => ({ key: l.ptype + l.ref, label: landingName(l.ptype, l.ref), value: l.pv, extra: `방문자 ${fmt.n(l.uv)}` }))} limit={20} />
            </Card>
          </div>
        </>
      )}
    </State>
  );
}

/* =========================================================
   5. 회원
   ========================================================= */
export function MembersTab({ from, to }) {
  const [term, setTerm] = useState("");
  const [qTerm, setQTerm] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setQTerm(term); setPage(1); }, 400); return () => clearTimeout(t); }, [term]);
  const { data: r, loading, error } = useReport("members", { from, to, q: qTerm, page });
  const { notify } = useApp();
  const resetLink = async (m) => {
    const x = await adminApi.post("members/resetlink", { uid: m.id });
    if (!x.ok) return notify(x.error);
    try { await navigator.clipboard.writeText(x.link); notify("재설정 링크를 복사했어요 (24시간 유효)"); } catch { window.prompt("아래 링크를 회원에게 보내주세요 (24시간 유효)", x.link); }
  };
  const dt = (ms) => (ms ? new Date(ms + 9 * 3600000).toISOString().slice(0, 16).replace("T", " ") : "-");
  return (
    <State loading={loading} error={error} data={r}>
      {r && (
        <>
          <Group label="회원 현황" cols="grid-cols-2 md:grid-cols-4">
            <Stat label="누적 회원" value={r.stats.total || 0} />
            <Stat label="기간 신규 가입" value={r.stats.fresh || 0} />
            <Stat label="소식 수신 동의" value={r.stats.marketing || 0} sub={fmt.pct(r.stats.total ? (r.stats.marketing || 0) / r.stats.total : 0, 0) + " 동의"} />
            <Stat label="최근 30일 로그인" value={r.stats.active30 || 0} sub="활성 회원" />
          </Group>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3" style={{ marginBottom: 12 }}>
            <div className="lg:col-span-2">
              <Card title="일별 가입자 수"><LineChart data={r.trend.map((d) => ({ x: d.day, y: d.signups }))} name="신규 가입" height={200} /></Card>
            </div>
            <Card title="관심 지역"><BarList rows={r.regions.map((x) => ({ key: x.k, label: x.k, value: x.n }))} limit={8} /></Card>
          </div>
          <Card title={`회원 목록 (${fmt.n(r.total)}명)`} sub="방문·찜·연락 클릭은 로그인한 상태의 활동만 집계됩니다" action={<DlBtn href="/api/admin/members.csv" label="전체 CSV" />}>
            <div style={{ position: "relative", marginBottom: 12, maxWidth: 280 }}>
              <Search size={14} color={C.sub} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
              <input className="pv-input" style={{ padding: "7px 10px 7px 30px", fontSize: 13 }} placeholder="이메일·닉네임 검색" value={term} onChange={(e) => setTerm(e.target.value)} />
            </div>
            <Table rows={r.list.map((m) => ({ ...m, _key: m.id }))} columns={[
              { key: "id", label: "번호", align: "right" },
              { key: "email", label: "이메일", max: 240 },
              { key: "nickname", label: "닉네임" },
              { key: "region", label: "관심 지역", render: (m) => m.region || "-" },
              { key: "interests", label: "관심 공간", max: 220, render: (m) => m.interests || "-" },
              { key: "marketing", label: "소식 수신", render: (m) => (m.marketing ? <span className="pv-status ok">동의</span> : <span className="pv-status cancel">미동의</span>) },
              { key: "created_at", label: "가입일시", render: (m) => dt(m.created_at) },
              { key: "last_login", label: "최근 로그인", render: (m) => dt(m.last_login) },
              { key: "visits", label: "방문", align: "right" },
              { key: "likes", label: "찜", align: "right" },
              { key: "clicks", label: "연락 클릭", align: "right" },
              { key: "_reset", label: "비밀번호", render: (m) => <button className="pv-link" style={{ fontSize: 12.5 }} onClick={() => resetLink(m)}>재설정 링크</button> },
            ]} empty={qTerm ? "검색 결과가 없어요" : "아직 가입한 회원이 없어요"} />
            {r.total > r.size && (
              <div className="flex items-center justify-center gap-2" style={{ marginTop: 12 }}>
                <button className="pv-btn pv-ghost" disabled={page <= 1} style={{ padding: "6px 12px", borderRadius: 9, fontSize: 13 }} onClick={() => setPage(page - 1)}>이전</button>
                <span style={{ fontSize: 13, color: C.sub }}>{page} / {Math.ceil(r.total / r.size)}</span>
                <button className="pv-btn pv-ghost" disabled={page >= Math.ceil(r.total / r.size)} style={{ padding: "6px 12px", borderRadius: 9, fontSize: 13 }} onClick={() => setPage(page + 1)}>다음</button>
              </div>
            )}
          </Card>
        </>
      )}
    </State>
  );
}

/* =========================================================
   6. 접수 관리 (입점 신청 · 예약 요청 · 문의)
   ========================================================= */
export function SubmissionsTab() {
  const { notify } = useApp();
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const { data: r, loading, error, reload } = useReport("submissions", { kind, status, page });
  const count = (k, s) => (r?.counts || []).filter((c) => (!k || c.kind === k) && (!s || c.status === s)).reduce((a, b) => a + b.n, 0);
  const change = async (id, st) => {
    const x = await adminApi.post("submissions/status", { id, status: st });
    if (!x.ok) return notify(x.error);
    notify(`상태를 '${STATUS[st]}'(으)로 바꿨어요`);
    reload();
  };
  const [testing, setTesting] = useState(false);
  const testAlert = async () => {
    setTesting(true);
    const x = await adminApi.post("alert/test", {});
    setTesting(false);
    if (!x.ok) return notify(x.error);
    notify(x.sent === x.total ? `운영자 메일 ${x.total}곳에 모두 보냈어요` : `운영자 메일 ${x.total}곳 중 ${x.sent}곳에만 보냈어요. 나머지는 주소 확인이 필요해요`);
  };
  const dt = (ms) => new Date(ms + 9 * 3600000).toISOString().slice(0, 16).replace("T", " ");
  const flat = (obj, pre = "") => Object.entries(obj || {}).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? flat(v, pre + k + ".") : [[pre + k, Array.isArray(v) ? v.join(", ") : String(v)]]));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 12.5, color: C.sub }}>입점 신청의 승인·보완은 '입점·호스트 관리'에서 처리하면 이 목록의 상태도 함께 바뀝니다.</div>
        <button className="pv-btn pv-ghost" style={{ padding: "7px 13px", borderRadius: 10, fontSize: 12.5 }} disabled={testing} onClick={testAlert}>{testing ? "보내는 중…" : "알림 메일 테스트"}</button>
      </div>
      <div className="flex flex-wrap gap-1.5" style={{ marginBottom: 8 }}>
        {[["", "전체"], ...Object.entries(KIND)].map(([k, label]) => (
          <button key={k} className={`pv-chip ${kind === k ? "on" : ""}`} style={{ padding: "6px 12px", fontSize: 13 }} onClick={() => { setKind(k); setPage(1); }}>{label} <span style={{ opacity: 0.6 }}>{r ? count(k, "") : ""}</span></button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5" style={{ marginBottom: 14 }}>
        {[["", "모든 상태"], ...Object.entries(STATUS)].map(([s, label]) => (
          <button key={s} className={`pv-chip ${status === s ? "on" : ""}`} style={{ padding: "5px 11px", fontSize: 12.5 }} onClick={() => { setStatus(s); setPage(1); }}>{label} <span style={{ opacity: 0.6 }}>{r ? count(kind, s) : ""}</span></button>
        ))}
      </div>
      <State loading={loading} error={error} data={r}>
        {r && (
          <Card title={`${KIND[kind] || "전체 접수"} ${fmt.n(r.total)}건`}>
            {!r.list.length ? <div style={{ fontSize: 13, color: C.sub, padding: "14px 0" }}>접수 내역이 없어요</div> : (
              <div style={{ overflowX: "auto" }}>
                <table className="pv-table">
                  <thead><tr><th>접수일시</th><th>종류</th><th>내용</th><th>연락처</th><th>상태</th><th></th></tr></thead>
                  <tbody>
                    {r.list.map((x) => (
                      <React.Fragment key={x.id}>
                        <tr>
                          <td style={{ whiteSpace: "nowrap" }}>{dt(x.created_at)}</td>
                          <td style={{ whiteSpace: "nowrap" }}>{KIND[x.kind] || x.kind}</td>
                          <td style={{ fontWeight: 700, minWidth: 220 }}>{x.title || x.id}{x.ref && <a href={`/space/${x.ref}`} target="_blank" rel="noreferrer" style={{ marginLeft: 6, color: C.sub }}><ExternalLink size={12} style={{ display: "inline" }} /></a>}</td>
                          <td style={{ minWidth: 160 }}>{x.contact || "-"}</td>
                          <td>
                            <select className="pv-select" style={{ padding: "5px 8px", fontSize: 12.5, width: 110 }} value={x.status} onChange={(e) => change(x.id, e.target.value)} aria-label="처리 상태">
                              {Object.entries(STATUS).map(([s, l]) => <option key={s} value={s}>{l}</option>)}
                            </select>
                          </td>
                          <td><button className="pv-link" style={{ fontSize: 12.5 }} onClick={() => setOpen(open === x.id ? null : x.id)}>{open === x.id ? <>닫기 <ChevronUp size={12} style={{ display: "inline" }} /></> : <>상세 <ChevronDown size={12} style={{ display: "inline" }} /></>}</button></td>
                        </tr>
                        {open === x.id && (
                          <tr><td colSpan={6} style={{ background: C.bg }}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1" style={{ fontSize: 12.5, padding: "6px 4px" }}>
                              {flat(x.payload).filter(([k]) => !["receivedAt"].includes(k)).map(([k, v]) => (
                                <div key={k} style={{ display: "flex", gap: 8, minWidth: 0 }}><span style={{ color: C.sub, flexShrink: 0, minWidth: 130 }}>{k}</span><span style={{ color: C.text, wordBreak: "break-all" }}>{v || "-"}</span></div>
                              ))}
                            </div>
                          </td></tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {r.total > 50 && (
              <div className="flex items-center justify-center gap-2" style={{ marginTop: 12 }}>
                <button className="pv-btn pv-ghost" disabled={page <= 1} style={{ padding: "6px 12px", borderRadius: 9, fontSize: 13 }} onClick={() => setPage(page - 1)}>이전</button>
                <span style={{ fontSize: 13, color: C.sub }}>{page} / {Math.ceil(r.total / 50)}</span>
                <button className="pv-btn pv-ghost" disabled={page >= Math.ceil(r.total / 50)} style={{ padding: "6px 12px", borderRadius: 9, fontSize: 13 }} onClick={() => setPage(page + 1)}>다음</button>
              </div>
            )}
          </Card>
        )}
      </State>
    </>
  );
}

/* =========================================================
   7. KPI 정의·목표
   ========================================================= */
export function KpiTab() {
  const { notify } = useApp();
  const { data: r } = useReport("targets", {});
  const [f, setF] = useState({});
  useEffect(() => { if (r?.targets) setF(r.targets); }, [r]);
  const save = async () => {
    const x = await adminApi.post("targets", f);
    if (!x.ok) return notify(x.error);
    setF(x.targets);
    notify("월간 목표를 저장했어요");
  };
  return (
    <>
      <Card title="월간 목표" sub="대시보드 '이번 달 목표'에 달성률로 표시됩니다. 비워 두면 표시하지 않아요." style={{ marginBottom: 12 }}>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {TARGET_FIELDS.map(([k, label, unit]) => (
            <label key={k} style={{ display: "block" }}>
              <span style={{ display: "block", fontSize: 12.5, fontWeight: 800, color: C.ink, marginBottom: 6 }}>{label}</span>
              <span className="flex items-center gap-1">
                <input className="pv-input" type="number" min={0} step={k === "conversionRate" ? 0.1 : 1} style={{ padding: "8px 10px" }} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value === "" ? undefined : Number(e.target.value) })} />
                <span style={{ fontSize: 12.5, color: C.sub }}>{unit}</span>
              </span>
            </label>
          ))}
        </div>
        <button className="pv-btn pv-primary" style={{ padding: "10px 18px", borderRadius: 11, fontSize: 14, marginTop: 14 }} onClick={save}><Save size={14} /> 목표 저장</button>
      </Card>
      <Card title="KPI 정의" sub="숫자가 무엇을 세는지, 왜 보는지" style={{ marginBottom: 12 }}>
        <div style={{ overflowX: "auto" }}>
          <table className="pv-table">
            <thead><tr><th>지표</th><th>정의</th><th>계산 방법</th><th>왜 보나</th></tr></thead>
            <tbody>{KPI_DEFS.map(([a, b, c, d]) => <tr key={a}><td style={{ fontWeight: 800, whiteSpace: "nowrap" }}>{a}</td><td style={{ minWidth: 220 }}>{b}</td><td style={{ minWidth: 200, color: C.sub }}>{c}</td><td style={{ minWidth: 180 }}>{d}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
      <Card title="수집 방식 메모">
        <ul className="pv-prose" style={{ fontSize: 13.5, margin: 0 }}>
          <li>방문 기록은 프빗 자체 데이터베이스(Cloudflare D1)에 저장하고, 13개월이 지나면 자동으로 지웁니다.</li>
          <li>IP 주소는 저장하지 않습니다. 접속 지역은 시·도 수준만 남깁니다. 검색엔진·미리보기 봇은 제외합니다.</li>
          <li>관리자로 로그인한 브라우저는 자동으로 통계에서 빠집니다. 다른 기기를 빼려면 주소 뒤에 <code>?pv_off=1</code> 을 붙여 한 번 접속하세요.</li>
          <li>choisijun.com 의 전체 KPI 수집(k1.js)은 별도로 계속 동작합니다. 그쪽은 브랜드 간 비교용 합계, 여기는 프빗 운영용 상세입니다.</li>
          <li>찜은 기기에 저장되므로, 같은 사람이 다른 기기에서 누르면 따로 셉니다.</li>
        </ul>
      </Card>
    </>
  );
}

/* 다른 관리자 화면에서 같이 쓰는 조각 */
export { Card, Group, State, NoData, Table, downloadCsv, DlBtn, Trend };
