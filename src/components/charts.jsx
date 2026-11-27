import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

/* ------------------------------------------------------------
   관리자용 차트 — 단일 계열(브랜드 바이올렛), SVG 직접 그리기
   규칙: 막대 ≤24px·끝 4px 라운드·기준선 쪽은 각지게, 선 2px, 면 10%,
        격자선 1px 실선(연하게), 마우스·키보드로 값 확인(툴팁), 값은 표로도 볼 수 있게
   ------------------------------------------------------------ */

export const V = {
  ink: "#0A0E1A", text: "#1A1F30", sub: "#6B7185", muted: "#9AA0B2",
  grid: "#ECEEF4", surface: "#FFFFFF", line: "#E7E9F1",
  series: "#6D5BFF", seriesHover: "#8A7BFF", wash: "rgba(109,91,255,0.10)",
  good: "#0E8A4F", bad: "#D03B3B",
};

export const fmt = {
  n: (v) => (v == null ? "-" : Math.round(v).toLocaleString("ko-KR")),
  compact: (v) => (v >= 10000 ? (v / 10000).toFixed(v >= 100000 ? 0 : 1).replace(/\.0$/, "") + "만" : Math.round(v).toLocaleString("ko-KR")),
  pct: (v, d = 1) => (v == null || !isFinite(v) ? "-" : (v * 100).toFixed(d).replace(/\.0$/, "") + "%"),
  dur: (ms) => {
    if (!ms) return "0초";
    const s = Math.round(ms / 1000);
    if (s < 60) return `${s}초`;
    const m = Math.floor(s / 60), r = s % 60;
    if (m < 60) return r ? `${m}분 ${r}초` : `${m}분`;
    return `${Math.floor(m / 60)}시간 ${m % 60}분`;
  },
  day: (d) => { const [, m, dd] = d.split("-"); return `${Number(m)}/${Number(dd)}`; },
  num1: (v) => (v == null ? "-" : (Math.round(v * 10) / 10).toLocaleString("ko-KR")),
};

/* 컨테이너 너비 측정 */
function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    setW(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/* 보기 좋은 최댓값과 눈금 */
function niceScale(max, count = 4) {
  if (!max || max <= 0) return { top: count, step: 1 };
  const raw = max / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw;
  const st = step < 1 ? 1 : step;
  return { top: Math.ceil(max / st) * st, step: st };
}

function Tip({ x, y, w, children }) {
  const left = Math.min(Math.max(x, 70), w - 70);
  return (
    <div role="status" style={{ position: "absolute", left, top: y, transform: "translate(-50%, calc(-100% - 10px))", background: V.ink, color: "#fff", borderRadius: 10, padding: "7px 11px", fontSize: 12, lineHeight: 1.45, pointerEvents: "none", whiteSpace: "nowrap", boxShadow: "0 8px 20px rgba(10,14,26,.25)", zIndex: 5 }}>
      {children}
    </div>
  );
}

/* ---------- 선 그래프 (일별 추이) ---------- */
export function LineChart({ data, height = 220, valueFmt = fmt.n, name = "값" }) {
  const [ref, w] = useWidth();
  const [hi, setHi] = useState(null);
  const pad = { l: 46, r: 14, t: 14, b: 28 };
  const pw = Math.max(w - pad.l - pad.r, 10), ph = height - pad.t - pad.b;
  const max = Math.max(0, ...data.map((d) => d.y || 0));
  const { top, step } = niceScale(max);
  const n = data.length;
  const X = (i) => pad.l + (n <= 1 ? pw / 2 : (i / (n - 1)) * pw);
  const Y = (v) => pad.t + ph - (v / top) * ph;
  const pts = data.map((d, i) => [X(i), Y(d.y || 0)]);
  const path = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = n ? `${path} L ${X(n - 1).toFixed(1)} ${Y(0)} L ${X(0).toFixed(1)} ${Y(0)} Z` : "";
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(pw / 64))));

  const pick = (clientX) => {
    const rect = ref.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const i = n <= 1 ? 0 : Math.round(((x - pad.l) / pw) * (n - 1));
    setHi(Math.min(Math.max(i, 0), n - 1));
  };
  const onKey = (e) => {
    if (e.key === "ArrowRight") setHi((h) => Math.min((h ?? -1) + 1, n - 1));
    if (e.key === "ArrowLeft") setHi((h) => Math.max((h ?? n) - 1, 0));
  };

  return (
    <div ref={ref} style={{ position: "relative", width: "100%", height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={`${name} 일별 추이`} tabIndex={0} onKeyDown={onKey} onBlur={() => setHi(null)}
          onPointerMove={(e) => pick(e.clientX)} onPointerLeave={() => setHi(null)} style={{ display: "block", outline: "none", touchAction: "pan-y" }}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={Y(t)} y2={Y(t)} stroke={V.grid} strokeWidth="1" />
              <text x={pad.l - 8} y={Y(t) + 4} textAnchor="end" fontSize="11" fill={V.sub} style={{ fontVariantNumeric: "tabular-nums" }}>{fmt.compact(t)}</text>
            </g>
          ))}
          {data.map((d, i) => (i % labelEvery === 0 || i === n - 1) && (
            <text key={d.x} x={X(i)} y={height - 8} textAnchor={i === 0 && n > 1 ? "start" : i === n - 1 && n > 1 ? "end" : "middle"} fontSize="11" fill={V.sub}>{fmt.day(d.x)}</text>
          ))}
          {n > 1 && <path d={area} fill={V.wash} />}
          {n > 1 && <path d={path} fill="none" stroke={V.series} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
          {(n === 1 || hi === null) && n > 0 && (
            <circle cx={pts[n - 1][0]} cy={pts[n - 1][1]} r="4" fill={V.series} stroke={V.surface} strokeWidth="2" />
          )}
          {hi !== null && n > 0 && (
            <g>
              <line x1={X(hi)} x2={X(hi)} y1={pad.t} y2={pad.t + ph} stroke={V.muted} strokeWidth="1" />
              <circle cx={pts[hi][0]} cy={pts[hi][1]} r="5" fill={V.series} stroke={V.surface} strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {hi !== null && n > 0 && (
        <Tip x={X(hi)} y={pts[hi][1]} w={w}>
          <div style={{ fontWeight: 800, fontSize: 13.5 }}>{valueFmt(data[hi].y)}</div>
          <div style={{ opacity: 0.75, display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 10, height: 2, background: V.series, display: "inline-block" }} /> {name} · {data[hi].x}
          </div>
        </Tip>
      )}
    </div>
  );
}

/* ---------- 세로 막대 (시간대·요일) ---------- */
export function Columns({ data, height = 170, valueFmt = fmt.n, labelEvery = 1, name = "값" }) {
  const [ref, w] = useWidth();
  const [hi, setHi] = useState(null);
  const pad = { l: 40, r: 8, t: 12, b: 24 };
  const pw = Math.max(w - pad.l - pad.r, 10), ph = height - pad.t - pad.b;
  const max = Math.max(0, ...data.map((d) => d.value || 0));
  const { top, step } = niceScale(max, 3);
  const band = pw / Math.max(data.length, 1);
  const bw = Math.max(2, Math.min(24, band - 2));
  const Y = (v) => pad.t + ph - (v / top) * ph;
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  const r = 4;
  const bar = (x, y, wd, h) => {
    if (h <= 0) return "";
    const rr = Math.min(r, h, wd / 2);
    return `M${x},${y + h} L${x},${y + rr} Q${x},${y} ${x + rr},${y} L${x + wd - rr},${y} Q${x + wd},${y} ${x + wd},${y + rr} L${x + wd},${y + h} Z`;
  };
  return (
    <div ref={ref} style={{ position: "relative", width: "100%", height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={`${name} 막대그래프`} style={{ display: "block" }}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={Y(t)} y2={Y(t)} stroke={V.grid} strokeWidth="1" />
              <text x={pad.l - 7} y={Y(t) + 4} textAnchor="end" fontSize="11" fill={V.sub} style={{ fontVariantNumeric: "tabular-nums" }}>{fmt.compact(t)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const x = pad.l + i * band + (band - bw) / 2;
            const h = Y(0) - Y(d.value || 0);
            return (
              <g key={d.label} tabIndex={0} onFocus={() => setHi(i)} onBlur={() => setHi(null)} onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(null)} style={{ outline: "none" }}>
                <rect x={pad.l + i * band} y={pad.t} width={band} height={ph} fill="transparent" />
                <path d={bar(x, Y(d.value || 0), bw, h)} fill={hi === i ? V.seriesHover : V.series} />
                {i % labelEvery === 0 && <text x={x + bw / 2} y={height - 7} textAnchor="middle" fontSize="11" fill={V.sub}>{d.short ?? d.label}</text>}
              </g>
            );
          })}
        </svg>
      )}
      {hi !== null && data[hi] && (
        <Tip x={pad.l + hi * band + band / 2} y={Y(data[hi].value || 0)} w={w}>
          <div style={{ fontWeight: 800, fontSize: 13.5 }}>{valueFmt(data[hi].value || 0)}</div>
          <div style={{ opacity: 0.75 }}>{data[hi].label}</div>
        </Tip>
      )}
    </div>
  );
}

/* ---------- 가로 막대 목록 (순위) — 값이 행마다 보이므로 표 역할도 한다 ---------- */
export function BarList({ rows, valueFmt = fmt.n, empty = "아직 데이터가 없어요", max: maxIn, limit }) {
  const list = limit ? rows.slice(0, limit) : rows;
  if (!list.length) return <div style={{ fontSize: 13, color: V.sub, padding: "14px 0" }}>{empty}</div>;
  const max = maxIn || Math.max(...list.map((r) => r.value || 0), 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {list.map((r, i) => (
        <div key={r.key ?? r.label ?? i} title={`${r.label}: ${valueFmt(r.value)}${r.sub ? " · " + r.sub : ""}`}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, marginBottom: 4 }}>
            <span style={{ color: V.text, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>
              {r.href ? <a href={r.href} target={r.external ? "_blank" : undefined} rel="noreferrer" style={{ color: "inherit", textDecoration: "none" }}>{r.label}</a> : r.label}
              {r.sub && <span style={{ color: V.sub, fontWeight: 500, marginLeft: 6 }}>{r.sub}</span>}
            </span>
            <span style={{ color: V.text, fontWeight: 800, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>{valueFmt(r.value)}{r.extra && <span style={{ color: V.sub, fontWeight: 600, marginLeft: 6 }}>{r.extra}</span>}</span>
          </div>
          <div style={{ height: 8, background: "#F1F2F7", borderRadius: "0 4px 4px 0" }}>
            <div style={{ height: 8, width: `${Math.max((r.value / max) * 100, r.value > 0 ? 1.5 : 0)}%`, background: V.series, borderRadius: "0 4px 4px 0" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- 퍼널 ---------- */
export function Funnel({ steps }) {
  const first = steps[0]?.value || 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {steps.map((s, i) => {
        const ofFirst = first ? s.value / first : 0;
        const prev = i ? steps[i - 1].value : null;
        const step = prev ? s.value / prev : null;
        return (
          <div key={s.label}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, marginBottom: 5 }}>
              <span style={{ fontWeight: 800, color: V.text }}>{i + 1}. {s.label}</span>
              <span style={{ fontVariantNumeric: "tabular-nums", color: V.text, fontWeight: 800 }}>
                {fmt.n(s.value)}
                <span style={{ color: V.sub, fontWeight: 600, marginLeft: 8 }}>{i === 0 ? "기준" : `전체의 ${fmt.pct(ofFirst)}`}{step !== null && i > 0 ? ` · 이전 단계의 ${fmt.pct(step)}` : ""}</span>
              </span>
            </div>
            <div style={{ height: 16, background: "#F1F2F7", borderRadius: "0 4px 4px 0" }}>
              <div style={{ height: 16, width: `${Math.max(ofFirst * 100, s.value > 0 ? 1 : 0)}%`, background: V.series, borderRadius: "0 4px 4px 0" }} />
            </div>
            {s.hint && <div style={{ fontSize: 11.5, color: V.sub, marginTop: 3 }}>{s.hint}</div>}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- KPI 타일 ---------- */
export function Stat({ label, value, prev, display, goodUp = true, sub, help }) {
  let delta = null;
  if (prev !== undefined && prev !== null) {
    if (prev === 0 && value === 0) delta = { t: "변화 없음", dir: 0 };
    else if (prev === 0) delta = { t: "새로 발생", dir: 1 };
    else {
      const ch = (value - prev) / Math.abs(prev);
      delta = { t: `${Math.abs(ch * 100).toFixed(Math.abs(ch) < 0.1 ? 1 : 0)}%`, dir: Math.abs(ch) < 0.0005 ? 0 : ch > 0 ? 1 : -1 };
    }
  }
  const good = delta && delta.dir !== 0 ? (delta.dir > 0) === goodUp : null;
  const Icon = !delta || delta.dir === 0 ? Minus : delta.dir > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <div style={{ background: V.surface, border: `1px solid ${V.line}`, borderRadius: 16, padding: "14px 16px", minWidth: 0 }} title={help}>
      <div style={{ fontSize: 12.5, color: V.sub, fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: V.ink, marginTop: 4, letterSpacing: "-0.02em", lineHeight: 1.15 }}>{display ?? fmt.n(value)}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 5, fontSize: 12, minHeight: 18, flexWrap: "wrap" }}>
        {delta && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 2, fontWeight: 800, color: good === null ? V.sub : good ? V.good : V.bad }}>
            <Icon size={13} strokeWidth={2.6} /> {delta.t}
          </span>
        )}
        {delta && <span style={{ color: V.muted }}>이전 기간 대비</span>}
        {sub && <span style={{ color: V.sub }}>{sub}</span>}
      </div>
    </div>
  );
}

/* ---------- 목표 진행 막대 ---------- */
export function Meter({ label, value, target, display, targetDisplay }) {
  const r = target ? value / target : 0;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5, gap: 8 }}>
        <span style={{ fontWeight: 800, color: V.text }}>{label}</span>
        <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 800, color: V.text }}>
          {display} <span style={{ color: V.sub, fontWeight: 600 }}>/ {targetDisplay} · {fmt.pct(r, 0)}</span>
        </span>
      </div>
      <div style={{ height: 8, background: "#E9E6FF", borderRadius: 4 }}>
        <div style={{ height: 8, width: `${Math.min(r * 100, 100)}%`, background: V.series, borderRadius: 4 }} />
      </div>
    </div>
  );
}
