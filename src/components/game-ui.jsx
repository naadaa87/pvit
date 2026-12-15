import React, { useEffect, useState, useRef } from "react";
import { X } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link } from "../lib/router.jsx";
import { LEVELS, BADGE_MAP, levelOf } from "../content/game.js";
import { onReward } from "../lib/game.js";

export const lvInfo = (lv) => LEVELS[Math.max(0, Math.min(LEVELS.length - 1, (lv || 1) - 1))];

/* Lv 칩 */
export function LevelChip({ level = 1, small, showName = true }) {
  const l = lvInfo(level);
  return (
    <span title={`Lv.${l.lv} ${l.name}`} style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: small ? "1px 6px" : "3px 9px", borderRadius: 999, background: `${l.color}1C`, color: l.color, fontSize: small ? 10.5 : 12, fontWeight: 900, whiteSpace: "nowrap", lineHeight: 1.5 }}>
      Lv.{l.lv}{showName && <span style={{ fontWeight: 800 }}>{l.name}</span>}
    </span>
  );
}

/* 닉네임 + 등급 + 대표 뱃지 (프로필 링크) */
export function Nick({ uid, nickname, level, title, size = 13.5 }) {
  const b = title ? BADGE_MAP[title] : null;
  const name = nickname || "탈퇴한 회원";
  const inner = (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: size, fontWeight: 800, color: C.text }}>
      {b && <span title={b.name} aria-label={b.name}>{b.icon}</span>}
      {name}
      {nickname && <LevelChip level={level} small showName={false} />}
      {nickname && (level || 1) >= 5 && <span style={{ fontSize: 10.5, fontWeight: 900, color: "#E0559C" }}>큐레이터</span>}
    </span>
  );
  return uid && nickname ? <Link to={`/u/${uid}`} style={{ textDecoration: "none" }}>{inner}</Link> : inner;
}

/* 경험치 바 */
export function LevelBar({ points = 0, dark }) {
  const l = levelOf(points);
  return (
    <div>
      <div className="flex justify-between" style={{ fontSize: 12.5, fontWeight: 700, color: dark ? "rgba(255,255,255,.75)" : C.sub, marginBottom: 6 }}>
        <span>Lv.{l.lv} {l.name}</span>
        <span>{l.next ? `다음 등급(${l.next.name})까지 ${l.toNext.toLocaleString()}P` : "최고 등급"}</span>
      </div>
      <div style={{ height: 10, borderRadius: 99, background: dark ? "rgba(255,255,255,.14)" : "#EEF0F6", overflow: "hidden" }}>
        <div style={{ width: `${Math.max(3, l.pct)}%`, height: "100%", borderRadius: 99, background: `linear-gradient(90deg, ${l.color}, ${C.violet2})`, transition: "width .8s ease" }} />
      </div>
    </div>
  );
}

/* 뱃지 타일 */
export function BadgeTile({ badge, owned, onClick, active }) {
  return (
    <button type="button" onClick={onClick} disabled={!onClick} title={badge.desc}
      style={{ background: owned ? "#fff" : "#F4F5F9", border: `1.5px solid ${active ? C.violet : owned ? C.line : "transparent"}`, borderRadius: 16, padding: "14px 10px", textAlign: "center", cursor: onClick ? "pointer" : "default", width: "100%" }}>
      <div style={{ fontSize: 30, filter: owned ? "none" : "grayscale(1) opacity(.35)", lineHeight: 1.1 }}>{badge.icon}</div>
      <div style={{ fontSize: 12.5, fontWeight: 900, color: owned ? C.ink : "#9AA0B4", marginTop: 7 }}>{badge.name}</div>
      <div style={{ fontSize: 11, color: owned ? C.sub : "#B0B5C6", marginTop: 3, lineHeight: 1.4 }}>{badge.desc}</div>
    </button>
  );
}

/* 포인트 획득 알림 + 등급 상승·뱃지 획득 축하 */
export function RewardLayer() {
  const [pops, setPops] = useState([]);
  const [modal, setModal] = useState(null);
  const seq = useRef(0);
  useEffect(() => onReward((r) => {
    if (r.pts > 0) {
      const id = ++seq.current;
      setPops((p) => [...p.slice(-2), { id, text: `+${r.pts}P`, label: r.label }]);
      setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 2600);
    }
    if (r.levelUp || r.badges.length) setModal({ level: r.levelUp, badges: r.badges });
  }), []);

  return (
    <>
      <div aria-live="polite" style={{ position: "fixed", right: 16, bottom: 86, zIndex: 400, display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-end", pointerEvents: "none" }}>
        {pops.map((p) => (
          <div key={p.id} className="pv-pop" style={{ background: "#fff", border: `1px solid ${C.line}`, boxShadow: "0 12px 30px rgba(16,22,43,.16)", borderRadius: 999, padding: "9px 16px", fontWeight: 900, fontSize: 14, color: C.ink, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ color: C.violet, fontSize: 16 }}>{p.text}</span>
            {p.label && <span style={{ color: C.sub, fontWeight: 700, fontSize: 12.5 }}>{p.label}</span>}
          </div>
        ))}
      </div>
      {modal && (
        <div role="dialog" aria-modal="true" onClick={() => setModal(null)} style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(10,14,26,.45)", display: "grid", placeItems: "center", padding: 20 }}>
          <div className="pv-up" onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 24, padding: "30px 26px 24px", width: "100%", maxWidth: 380, textAlign: "center", position: "relative", overflow: "hidden" }}>
            <div aria-hidden="true" className="pv-confetti" />
            <button onClick={() => setModal(null)} aria-label="닫기" style={{ position: "absolute", right: 12, top: 12, background: "none", border: "none", cursor: "pointer" }}><X size={20} color={C.sub} /></button>
            {modal.level ? (
              <>
                <div style={{ fontSize: 13, fontWeight: 900, color: C.violet, letterSpacing: ".08em" }}>LEVEL UP</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: C.ink, marginTop: 8 }}>Lv.{modal.level} {lvInfo(modal.level).name}</div>
                <div style={{ fontSize: 13.5, color: C.sub, marginTop: 8 }}>새 혜택: {lvInfo(modal.level).perk}</div>
              </>
            ) : (
              <div style={{ fontSize: 13, fontWeight: 900, color: C.violet, letterSpacing: ".08em" }}>NEW BADGE</div>
            )}
            {modal.badges.length > 0 && (
              <div className="flex flex-wrap justify-center gap-3" style={{ marginTop: 18 }}>
                {modal.badges.map((b) => (
                  <div key={b.id} style={{ width: 104 }}>
                    <div style={{ fontSize: 40 }}>{b.icon}</div>
                    <div style={{ fontWeight: 900, fontSize: 13.5, marginTop: 4 }}>{b.name}</div>
                    <div style={{ fontSize: 11.5, color: C.sub, marginTop: 2 }}>{b.desc}</div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2" style={{ marginTop: 22 }}>
              <Link to="/badges" onClick={() => setModal(null)} className="pv-btn pv-ghost" style={{ flex: 1, padding: 12, borderRadius: 12 }}>내 뱃지 보기</Link>
              <button onClick={() => setModal(null)} className="pv-btn pv-primary" style={{ flex: 1, padding: 12, borderRadius: 12 }}>좋아요</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* 별점 */
export function Stars({ value = 0, size = 15, onChange }) {
  return (
    <span style={{ display: "inline-flex", gap: 2 }} role={onChange ? "radiogroup" : undefined} aria-label={`별점 ${value}점`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = value >= n - 0.25;
        const st = { fontSize: size, color: on ? "#F5B400" : "#D6D9E3", lineHeight: 1, background: "none", border: "none", padding: onChange ? 2 : 0, cursor: onChange ? "pointer" : "default" };
        return onChange
          ? <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}점`} onClick={() => onChange(n)} style={st}>★</button>
          : <span key={n} style={st}>★</span>;
      })}
    </span>
  );
}
