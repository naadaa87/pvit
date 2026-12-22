import React, { useState, useEffect } from "react";
import { Menu, X, Search, Building2, LayoutDashboard, UserRound } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { Container, Logo } from "./ui.jsx";
import { LevelChip } from "./game-ui.jsx";
import { LangSwitch } from "../pages/intl/IntlPages.jsx";
import { gameApi, onReward } from "../lib/game.js";
import { fmtP } from "../content/game.js";

const NAV = [
  ["/search", "공간찾기"],
  ["/community", "커뮤니티"],
  ["/play", "놀이터"],
  ["/ranking", "랭킹", true],
  ["/guide", "가이드"],
  ["/hotdeal", "핫딜", true],
  ["/host", "호스트 입점"],
];

export function Header() {
  const { pathname } = useRoute();
  const { member } = useApp();
  const isHost = !!member?.host;
  const [open, setOpen] = useState(false);
  const [game, setGame] = useState(null);
  useEffect(() => {
    if (!member) { setGame(null); return; }
    gameApi.me().then((r) => r.ok && !r.guest && setGame({ points: r.profile.points, level: r.profile.level }));
    return onReward((r) => setGame((g) => g ? { points: r.points ?? g.points + r.pts, level: r.levelUp || g.level } : g));
  }, [member]);
  const active = (p) => pathname === p || (p !== "/" && pathname.startsWith(p + "/")) || (p === "/host" && pathname.startsWith("/host"));

  return (
    <header style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(255,255,255,.88)", backdropFilter: "blur(14px)", borderBottom: `1px solid ${C.line}` }}>
      <Container className="flex items-center justify-between whitespace-nowrap">
        <div className="flex items-center gap-5 xl:gap-8" style={{ height: 64 }}>
          <Logo />
          <nav className="hidden lg:flex items-center gap-1" aria-label="주 메뉴">
            {NAV.map(([to, label, wide]) => (
              <Link key={to} to={to} className={`pv-btn ${wide ? "hidden xl:inline-flex" : ""}`} style={{ background: active(to) ? C.violetSoft : "transparent", color: active(to) ? C.violet : C.text, padding: "8px 11px", borderRadius: 10, fontSize: 14.5 }}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="hidden lg:flex items-center gap-2">
          <LangSwitch compact />
          {member ? (
            <Link to="/mypage" className="pv-btn" style={{ padding: "7px 10px", borderRadius: 11, fontSize: 13.5, color: C.text, background: "transparent" }}>
              <UserRound size={15} /> {member.nickname}
              {game && <><LevelChip level={game.level} small showName={false} /><span style={{ fontSize: 12, fontWeight: 900, color: C.violet }}>{fmtP(game.points)}</span></>}
            </Link>
          ) : (
            <span className="flex items-center" style={{ fontSize: 13.5, fontWeight: 700, marginRight: 4 }}>
              <Link to="/login" style={{ color: C.text, textDecoration: "none", padding: "8px 8px" }}>로그인</Link>
              <span style={{ color: C.line }}>|</span>
              <Link to="/signup" style={{ color: C.violet, textDecoration: "none", padding: "8px 8px" }}>회원가입</Link>
            </span>
          )}
          {isHost ? (
            <Link to="/host/center" className="pv-btn pv-ghost" style={{ padding: "9px 16px", borderRadius: 11, fontSize: 13.5 }}>
              <LayoutDashboard size={15} /> 호스트 센터
            </Link>
          ) : (
            <Link to="/host/apply" className="pv-btn pv-ghost" style={{ padding: "9px 16px", borderRadius: 11, fontSize: 13.5 }}>
              <Building2 size={15} /> 공간 등록
            </Link>
          )}

        </div>
        <div className="lg:hidden flex items-center">
          <LangSwitch compact />
        <button aria-label="메뉴" style={{ background: "none", border: "none", cursor: "pointer", padding: 8 }} onClick={() => setOpen(!open)}>
          {open ? <X size={24} color={C.ink} /> : <Menu size={24} color={C.ink} />}
        </button>
        </div>
      </Container>
      {open && (
        <div className="lg:hidden pv-up" style={{ borderTop: `1px solid ${C.line}`, background: "#fff" }}>
          <Container className="py-3">
            {[...NAV, ["/about", "PVIT 소개"]].map(([to, label]) => (
              <Link key={to} to={to} onClick={() => setOpen(false)} className="pv-btn w-full" style={{ justifyContent: "flex-start", background: active(to) ? C.violetSoft : "transparent", color: active(to) ? C.violet : C.text, padding: "13px 12px", borderRadius: 10, fontSize: 15.5 }}>
                {label}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-2" style={{ marginTop: 8 }}>
              {member ? (
                <Link to="/mypage" onClick={() => setOpen(false)} className="pv-btn pv-ghost col-span-2" style={{ padding: "13px", borderRadius: 12, fontSize: 14.5 }}>
                  <UserRound size={16} /> {member.nickname}님 · 마이페이지 {game && <b style={{ color: C.violet }}>{fmtP(game.points)}</b>}
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="pv-btn pv-ghost" style={{ padding: "13px", borderRadius: 12, fontSize: 14.5 }}>로그인</Link>
                  <Link to="/signup" onClick={() => setOpen(false)} className="pv-btn pv-ghost" style={{ padding: "13px", borderRadius: 12, fontSize: 14.5, color: C.violet }}>회원가입</Link>
                </>
              )}
              <Link to={isHost ? "/host/center" : "/host/apply"} onClick={() => setOpen(false)} className="pv-btn pv-ghost" style={{ padding: "13px", borderRadius: 12, fontSize: 14.5 }}>
                {isHost ? "호스트 센터" : "공간 등록"}
              </Link>
              <Link to="/search" onClick={() => setOpen(false)} className="pv-btn pv-primary" style={{ padding: "13px", borderRadius: 12, fontSize: 14.5 }}>
                <Search size={16} /> 공간 찾기
              </Link>
            </div>
          </Container>
        </div>
      )}
    </header>
  );
}
