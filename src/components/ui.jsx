import React, { useState, useEffect } from "react";
import { Lock, BadgeCheck, Info, CheckCircle2, ChevronRight, AlertCircle, X, Check, MapPinned } from "lucide-react";
import { C } from "../styles/tokens.js";

import { Link } from "../lib/router.jsx";

export function Container({ children, className = "", style, lang }) {
  return <div className={`pv-wrap mx-auto ${className}`} style={style} lang={lang}>{children}</div>;
}

export function Logo({ dark, size = 21 }) {
  return <Link to="/" className="pv-wordmark" aria-label="프빗 홈">
    <img src="/pvit/logo.svg" alt="pvit." className={dark ? "pv-white" : ""} width={Math.round(size * 4.3)} height={Math.round(size * 1.75)} />
  </Link>;
}

// The order is independent of ranking, taxonomy order and translated labels.
export const CATEGORY_ORDER = ["파티·모임", "다이닝·쿠킹", "스파·웰니스", "영화·게임", "아웃도어·캠핑", "키즈·패밀리", "운동·스포츠", "업무·스터디", "행사·웨딩", "취미·연습"];
export function CategoryIcon({ name, size = 40 }) {
  const index = CATEGORY_ORDER.indexOf(name);
  return index < 0 ? <Lock aria-hidden="true" size={size} strokeWidth={1.35} /> :
    <img src={`/pvit/cat${index}.svg`} alt="" width={size} height={size} className="pv-line-art" />;
}

export function VerifyBadge({ grade, size = "sm", v, label }) {
  const big = size === "lg";
  if (grade !== "A" && grade !== "B" && v) {
    return (
      <span title="상호·주소를 공개 자료로 확인한 공간" style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: big ? "6px 12px" : "4px 9px", borderRadius: 5, background: "#f1f2f6", color: "#505260", fontSize: big ? 13 : 11.5, fontWeight: 595 }}>
        <MapPinned size={big ? 15 : 12} /> {label?.address || "주소 확인"}
      </span>
    );
  }
  if (grade === "A" || grade === "B") {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: big ? "6px 12px" : "4px 9px", borderRadius: 5, background: "#edF6f2", color: "#286650", fontSize: big ? 13 : 11.5, fontWeight: 595 }}>
        <BadgeCheck size={big ? 15 : 12} /> {grade === "A" ? "호스트 인증" : "공식채널 검증"}
      </span>
    );
  }
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: big ? "6px 12px" : "4px 9px", borderRadius: 5, background: "#f5f3f0", color: "#706257", fontSize: big ? 13 : 11.5, fontWeight: 595 }}>
      <Info size={big ? 15 : 12} /> {label?.pending || "정보 확인 중"}
    </span>
  );
}

/* 프라이빗 구조 등급 — S 독채·단독대관 / A 독립룸 / B 구획·부스 */
export function PrivacyGrade({ pg, dark, locale = "ko" }) {
  if (!pg) return null;
  const txt = { S: { ko: "S · 독채·단독", en: "S · Whole venue", zh: "S · 整场独享", ja: "S · 一棟貸切" }, A: { ko: "A · 독립룸", en: "A · Private room", zh: "A · 独立包间", ja: "A · 個室" }, B: { ko: "B · 구획형", en: "B · Booth", zh: "B · 隔间", ja: "B · ブース" } }[pg];
  if (!txt) return null;
  const col = { S: "#7C3AED", A: "#2563EB", B: "#64748B" }[pg];
  return (
    <span title="프빗 프라이빗 구조 등급" style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 9px", borderRadius: 5, background: dark ? "rgba(255,255,255,.16)" : `${col}16`, color: dark ? "#fff" : col, fontSize: 11.5, fontWeight: 660 }}>
      <Lock size={11} /> {txt[locale] || txt.ko}
    </span>
  );
}

export function PrivacyTag({ form, dark }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 11px", borderRadius: 5, background: dark ? "rgba(255,255,255,.12)" : C.violetSoft, color: dark ? "#fff" : C.violet, fontSize: 12, fontWeight: 595 }}>
      <Lock size={12} /> {form}
    </span>
  );
}

// Only cache the three matching original covers. A host edit must supersede the cached image.
const coverFiles = {
  "PVIT-30020": "32p3EjpCFAnFY97j.jpg",
  "PVIT-20150": "DuFS9mctBH4S67ua.jpg",
  "PVIT-30001": "NHnRrRUa8SSKgfzg.jpg",
};
export function SpaceImg({ space, className = "", style = {}, iconSize = 44, small }) {
  const [failed, setFailed] = useState([]);
  const original = space.img;
  const cache = small && !space.host && !space.thumb && coverFiles[space.id] &&
    original === `https://ssople.com/api/img/u/202610/${coverFiles[space.id]}` && `/pvit/${space.id}-0.webp`;
  const src = [cache, small && space.thumb, original].find(url => url && !failed.includes(url));
  return (
    <div className={`pv-space-img relative overflow-hidden ${src ? "has-photo" : "is-empty"} ${className}`} style={style}>
      {src ? <img key={src} src={src} alt={`${space.n} 대표 사진`} loading="lazy" decoding="async"
        onError={() => setFailed(prev => [...prev, src])} /> :
        <CategoryIcon name={space.kind.c1} size={iconSize} />}
    </div>
  );
}

export function Toast({ msg }) {
  if (!msg) return null;
  return (
    <div className="pv-toast" style={{ position: "fixed", left: 0, right: 0, zIndex: 200, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div role="status" className="pv-up" style={{ background: C.ink, color: "#fff", padding: "12px 22px", borderRadius: 999, fontSize: 14, fontWeight: 600, boxShadow: "0 12px 32px rgba(10,14,26,.4)", display: "flex", alignItems: "center", gap: 8, maxWidth: "90vw" }}>
        <CheckCircle2 size={16} color={C.violet2} /> {msg}
      </div>
    </div>
  );
}

export function SectionHead({ eyebrow, title, sub, action, to, query, as = "h2" }) {
  const H = as;
  return (
    <div className="pv-section-heading flex items-end justify-between gap-4 mb-6">
      <div>
        {eyebrow && <div style={{ color: C.violet, fontWeight: 595, fontSize: 11.5, letterSpacing: ".16em", marginBottom: 6 }}>{eyebrow}</div>}
        <H style={{ fontSize: "clamp(20px, 3vw, 27px)", fontWeight: 660, color: C.ink, letterSpacing: "-0.02em", margin: 0 }}>{title}</H>
        {sub && <p style={{ color: C.sub, marginTop: 6, fontSize: 14.5, margin: "6px 0 0" }}>{sub}</p>}
      </div>
      {action && to && (
        <Link to={to} query={query} className="pv-link flex items-center gap-1" style={{ fontSize: 14, flexShrink: 0 }}>
          {action} <ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}

export function VerifyNotice({ compact }) {
  return (
    <div style={{ background: "#f7f7f9", border: `1px solid ${C.line}`, borderRadius: 8, padding: compact ? "10px 14px" : "14px 18px", display: "flex", gap: 10, alignItems: "flex-start" }}>
      <AlertCircle size={17} color={C.sub} style={{ flexShrink: 0, marginTop: 1 }} />
      <div style={{ fontSize: compact ? 12.5 : 13.5, color: C.sub, lineHeight: 1.55 }}>
        공개 자료를 바탕으로 정리한 정보입니다. ‘주소 확인’은 전체 주소를 확인한 곳이며, 지도는 업체 페이지 또는 검색 결과로 연결됩니다. 방문 전 운영 여부와 요금을 확인해 주세요. 운영자는 <Link to="/host" className="pv-link" style={{ color: C.sub }}>호스트 등록</Link>으로 정보를 직접 관리할 수 있어요.
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = 520 }) {
  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 180, display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }} role="dialog" aria-modal="true" aria-label={title}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(10,14,26,.55)", backdropFilter: "blur(3px)" }} onClick={onClose} />
      <div className="pv-up" style={{ position: "relative", width: `min(${width}px, 100%)`, maxHeight: "90vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: "22px 22px 24px", boxShadow: "0 30px 80px rgba(10,14,26,.4)" }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 660, fontSize: 18, color: C.ink }}>{title}</div>
          <button onClick={onClose} aria-label="닫기" style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}><X size={20} color={C.sub} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, required, hint, error, children, full }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label style={{ display: "block", fontWeight: 595, fontSize: 13.5, color: C.ink, marginBottom: 7 }}>
        {label} {required && <span style={{ color: C.coral }}>*</span>}
        {hint && <span style={{ fontWeight: 500, color: C.sub, fontSize: 12, marginLeft: 6 }}>{hint}</span>}
      </label>
      {children}
      {error && <div style={{ fontSize: 12, color: C.coral, marginTop: 5, fontWeight: 600 }}>{error}</div>}
    </div>
  );
}

export function Switch({ on, onChange, label, desc }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex items-center justify-between gap-3 w-full" style={{ background: "#fff", border: `1.5px solid ${on ? C.violet : C.line}`, borderRadius: 13, padding: "12px 14px", cursor: "pointer", textAlign: "left" }} aria-pressed={on}>
      <span>
        <span style={{ display: "block", fontWeight: 595, fontSize: 14, color: C.ink }}>{label}</span>
        {desc && <span style={{ display: "block", fontSize: 12, color: C.sub, marginTop: 2 }}>{desc}</span>}
      </span>
      <span className={`pv-switch ${on ? "on" : ""}`} aria-hidden="true" />
    </button>
  );
}

export function CheckRow({ on, onChange, label, desc, required }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex items-start gap-3 w-full" style={{ background: on ? C.violetSoft : "#fff", border: `1.5px solid ${on ? C.violet : C.line}`, borderRadius: 13, padding: "13px 14px", cursor: "pointer", textAlign: "left" }} aria-pressed={on}>
      <span style={{ width: 22, height: 22, borderRadius: 7, border: `2px solid ${on ? C.violet : "#C9CEDD"}`, background: on ? C.violet : "#fff", display: "grid", placeItems: "center", flexShrink: 0, marginTop: 1 }}>
        {on && <Check size={14} color="#fff" strokeWidth={3} />}
      </span>
      <span>
        <span style={{ display: "block", fontWeight: 595, fontSize: 14, color: C.ink }}>{label} {required && <span style={{ color: C.coral }}>*</span>}</span>
        {desc && <span style={{ display: "block", fontSize: 12.5, color: C.sub, marginTop: 3, lineHeight: 1.5 }}>{desc}</span>}
      </span>
    </button>
  );
}

export function Steps({ steps, current }) {
  return (
    <div className="flex items-center gap-2" style={{ overflowX: "auto", paddingBottom: 4 }}>
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <div className={`pv-step ${i === current ? "on" : i < current ? "done" : ""}`} style={{ flexShrink: 0 }}>
            <span className="pv-step-dot">{i < current ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
            <span style={{ fontSize: 13, fontWeight: i === current ? 900 : 600, color: i === current ? C.ink : C.sub, whiteSpace: "nowrap" }}>{s}</span>
          </div>
          {i < steps.length - 1 && <span style={{ width: 18, height: 2, background: i < current ? C.green : C.line, flexShrink: 0 }} />}
        </React.Fragment>
      ))}
    </div>
  );
}

export function Status({ s }) {
  const map = { req: ["요청", "req"], ok: ["확정", "ok"], done: ["이용완료", "done"], cancel: ["취소", "cancel"], review: ["검수 중", "req"], live: ["인증·노출 중", "ok"], fix: ["보완 요청", "hot"], draft: ["임시저장", "cancel"] };
  const [label, cls] = map[s] || [s, "cancel"];
  return <span className={`pv-status ${cls}`}>{label}</span>;
}

export function Breadcrumb({ items }) {
  return (
    <nav aria-label="breadcrumb" className="flex items-center gap-1.5" style={{ fontSize: 12.5, color: C.sub, marginBottom: 14, flexWrap: "wrap" }}>
      {items.map((it, i) => (
        <React.Fragment key={i}>
          {i > 0 && <ChevronRight size={12} />}
          {it.to ? <Link to={it.to} query={it.query} style={{ color: C.sub, fontWeight: 600, textDecoration: "none" }}>{it.name}</Link> : <span style={{ color: C.ink, fontWeight: 545 }}>{it.name}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function Empty({ icon: Icon, title, desc, action, to }) {
  return (
    <div style={{ textAlign: "center", padding: "56px 20px", background: "#fff", borderRadius: 10, border: `1px solid ${C.line}` }}>
      {Icon && <Icon size={34} color={C.sub} style={{ margin: "0 auto 12px" }} />}
      <div style={{ fontWeight: 595, fontSize: 16.5, color: C.ink }}>{title}</div>
      {desc && <div style={{ fontSize: 14, color: C.sub, marginTop: 6 }}>{desc}</div>}
      {action && to && <Link to={to} className="pv-btn pv-ghost" style={{ padding: "10px 20px", borderRadius: 11, fontSize: 13.5, marginTop: 14 }}>{action}</Link>}
    </div>
  );
}
