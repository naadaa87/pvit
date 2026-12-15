import React, { useEffect, useState } from "react";
import { CalendarCheck, Flame, Trophy, Award, Save } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { gameApi, ago } from "../lib/game.js";
import { ACTIONS, BADGE_MAP, fmtP } from "../content/game.js";
import { LevelBar, LevelChip } from "./game-ui.jsx";

const card = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 22, padding: "clamp(20px, 4vw, 28px)" };

/* 마이페이지 — 포인트·등급·출석·포인트 내역·한 줄 소개 */
export function MyGame() {
  const { member, notify } = useApp();
  const [me, setMe] = useState(null);
  const [bio, setBio] = useState("");
  const load = () => gameApi.me().then((r) => { if (r.ok && !r.guest) { setMe(r); setBio(r.profile.bio || ""); } else setMe(r); });
  useEffect(() => { load(); }, [member?.id]);

  if (!me) return <div className="pv-skel" style={{ height: 180, borderRadius: 22, marginBottom: 16 }} />;
  if (!me.ok) return null; // 서버 준비 전에는 숨김
  const p = me.profile;
  const t = me.today;

  const checkin = async () => {
    const r = await gameApi.checkin();
    if (!r.ok) return notify(r.error);
    notify(`출석 완료! ${r.streak}일째 연속`);
    load();
  };
  const saveBio = async () => {
    const r = await gameApi.bio(bio);
    if (!r.ok) return notify(r.error);
    notify("한 줄 소개를 저장했어요");
    const a = await gameApi.act("profile");
    if (!a.ok && a.error && !a.reason) notify(a.error);
    load();
  };

  return (
    <section style={{ ...card, marginBottom: 16, background: "linear-gradient(135deg, #F7F5FF 0%, #fff 60%)" }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <span style={{ fontSize: 30, fontWeight: 900, color: C.ink }}>{fmtP(p.points)}</span>
          <LevelChip level={p.level} />
          {p.title && BADGE_MAP[p.title] && <span title={BADGE_MAP[p.title].name} style={{ fontSize: 20 }}>{BADGE_MAP[p.title].icon}</span>}
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={checkin} disabled={t.checked} className="pv-btn pv-primary" style={{ padding: "10px 16px", borderRadius: 11, fontSize: 13.5, opacity: t.checked ? 0.55 : 1 }}>
            <CalendarCheck size={15} /> {t.checked ? "오늘 출석 완료" : `출석 체크 +${ACTIONS.checkin.pts}P`}
          </button>
          <Link to="/play" className="pv-btn pv-ghost" style={{ padding: "10px 14px", borderRadius: 11, fontSize: 13.5 }}>놀이터</Link>
        </div>
      </div>
      <div style={{ marginTop: 14 }}><LevelBar points={p.points} /></div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" style={{ marginTop: 14 }}>
        {[
          [Flame, "연속 출석", `${p.streak}일`, C.coral, null],
          [Trophy, "전체 랭킹", `${me.rank}위`, C.gold, "/ranking"],
          [Award, "뱃지", `${p.badges.length}개`, C.violet, "/badges"],
          [CalendarCheck, "오늘 획득", `+${t.earned}P`, C.green, null],
        ].map(([I, k, v, col, to]) => {
          const inner = (
            <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: "12px 14px" }}>
              <div className="flex items-center gap-1.5" style={{ fontSize: 12, color: C.sub, fontWeight: 700 }}><I size={13} color={col} /> {k}</div>
              <div style={{ fontWeight: 900, fontSize: 18, color: C.ink, marginTop: 4 }}>{v}</div>
            </div>
          );
          return to ? <Link key={k} to={to} style={{ textDecoration: "none" }}>{inner}</Link> : <div key={k}>{inner}</div>;
        })}
      </div>

      <div style={{ marginTop: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: C.ink, marginBottom: 6 }}>한 줄 소개 {!me.stats.profile && <span style={{ color: C.violet, fontWeight: 700 }}>· 관심 지역·관심 공간과 함께 채우면 +{ACTIONS.profile.pts}P</span>}</div>
        <div className="flex gap-2">
          <input className="pv-input" maxLength={80} placeholder="예) 주말마다 프라이빗 사우나 찾아다니는 직장인" value={bio} onChange={(e) => setBio(e.target.value)} />
          <button onClick={saveBio} className="pv-btn pv-ghost" style={{ padding: "0 14px", borderRadius: 11, flexShrink: 0 }}><Save size={15} /></button>
        </div>
      </div>

      {me.log.length > 0 && (
        <details style={{ marginTop: 16 }}>
          <summary style={{ cursor: "pointer", fontSize: 13.5, fontWeight: 800, color: C.ink }}>포인트 내역 (최근 30건)</summary>
          <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", maxHeight: 260, overflowY: "auto" }}>
            {me.log.map((l, i) => (
              <li key={i} className="flex justify-between" style={{ padding: "7px 0", borderBottom: `1px solid ${C.line}`, fontSize: 13 }}>
                <span>{ACTIONS[l.action]?.label || l.action}{l.action === "admin" && l.ref ? ` · ${l.ref}` : ""}</span>
                <span style={{ color: C.sub }}>{ago(l.ts)} <b style={{ color: l.pts > 0 ? C.violet : C.coral, marginLeft: 6 }}>{l.pts > 0 ? "+" : ""}{l.pts}P</b></span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
