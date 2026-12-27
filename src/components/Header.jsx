import React, { useState, useEffect } from "react";
import { Menu, X, Search, Home, MessagesSquare, Heart, UserRound } from "lucide-react";
import { SpaceCard } from "./SpaceCard.jsx";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { Container, Logo, Modal, Empty } from "./ui.jsx";
import { LevelChip } from "./game-ui.jsx";
import { LangSwitch } from "../pages/intl/IntlPages.jsx";
import { gameApi, onReward } from "../lib/game.js";
import { fmtP } from "../content/game.js";

const NAV = [
  ["/search", "공간 찾기"], ["/guide", "공간 가이드"], ["/community", "커뮤니티"],
  ["/play", "놀이터"], ["/hotdeal", "핫딜"], ["/ranking", "랭킹"],
];

export function Header() {
  const { pathname } = useRoute();
  const { member, data, wish } = useApp();
  const [saved, setSaved] = useState(false);
  const isHost = !!member?.host;
  const [open, setOpen] = useState(false);
  const [game, setGame] = useState(null);
  useEffect(() => {
    if (!member) { setGame(null); return; }
    gameApi.me().then((r) => r.ok && !r.guest && setGame({ points: r.profile.points, level: r.profile.level }));
    return onReward((r) => setGame((g) => g ? { points: r.points ?? g.points + r.pts, level: r.levelUp || g.level } : g));
  }, [member]);
  const active = (p) => pathname === p || (p !== "/" && pathname.startsWith(p + "/")) || (p === "/host" && pathname.startsWith("/host"));

  useEffect(() => { setOpen(false); setSaved(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e) => { if (e.key === "Escape" || (e.type === "pointerdown" && !e.target.closest(".pv-nav-shell"))) setOpen(false); };
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", dismiss);
    return () => { document.removeEventListener("keydown", dismiss); document.removeEventListener("pointerdown", dismiss); };
  }, [open]);
  const showSaved = () => { setOpen(false); setSaved(true); };
  const spaces = [...wish].map(id => data.byId[id]).filter(Boolean);
  const showDock = ["/", "/search", "/guide", "/community", "/hotdeal", "/play", "/mypage", "/ranking", "/badges", "/about", "/faq"].includes(pathname) || /^\/(region|category)\//.test(pathname);
  const navLink = ([to, label]) => (
    <Link key={to} to={to} aria-current={active(to) ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>
  );

  return (
    <>
      <header className="pv-nav-shell">
        <Container className="pv-nav-bar">
          <Logo />
          <nav aria-label="주 메뉴">{NAV.map(navLink)}</nav>
          <div className="pv-nav-utils">
            <Link className="pv-host-label" to={isHost ? "/host/center" : "/host"}>{isHost ? "호스트 센터" : "호스트 입점"}</Link>
            <div className="pv-locale"><LangSwitch compact /></div>
            <button aria-label="찜한 공간" className="pv-saved" onClick={showSaved}>
              <Heart size={22} strokeWidth={1.65} fill={spaces.length ? "currentColor" : "none"} />
            </button>
            {member && <Link to="/mypage" className="pv-account-name"><UserRound size={17} /><span className="pv-clamp1">{member.nickname}</span>
              {game && <><LevelChip level={game.level} small showName={false} /><b>{fmtP(game.points)}</b></>}
            </Link>}
            <button aria-label="메뉴" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X size={22} /> : <Menu size={23} strokeWidth={1.65} />}
            </button>
          </div>
          {open && <div className="pv-nav-menu pv-up">
            <div className="pv-nav-login">
              {member ? <Link to="/mypage" onClick={() => setOpen(false)}>{member.nickname}님 · 마이페이지 {game && fmtP(game.points)}</Link>
                : <>{navLink(["/login", "로그인"])}{navLink(["/signup", "회원가입"])}</>}
            </div>
            {NAV.map(navLink)}
            <button onClick={showSaved}>찜한 공간 · {spaces.length}</button>
            <hr />
            {navLink(["/host", "호스트 입점"])}
            {navLink(["/host/apply", "공간 등록"])}
            {isHost && navLink(["/host/center", "호스트 센터"])}
            {navLink(["/about", "PVIT 소개"])}
          </div>}
        </Container>
      </header>
      {showDock && <nav className="pv-dock pv-noprint" aria-label="모바일 하단 메뉴">
        <Link to="/" aria-current={active("/") ? "page" : undefined}><Home />홈</Link>
        <Link to="/search" aria-current={active("/search") ? "page" : undefined}><Search />공간 찾기</Link>
        <button onClick={showSaved}><Heart />찜</button>
        <Link to="/community" aria-current={active("/community") ? "page" : undefined}><MessagesSquare />커뮤니티</Link>
        <Link to="/mypage" aria-current={active("/mypage") ? "page" : undefined}><UserRound />마이</Link>
      </nav>}
      <Modal title="찜한 공간" width={610} open={saved} onClose={() => setSaved(false)}>
        <div onClick={e => { if (e.target.closest("a")) setSaved(false); }}>
          {spaces.length ? spaces.map(space => <SpaceCard key={space.id} row space={space} />)
            : <Empty icon={Heart} title="아직 찜한 공간이 없어요" desc="마음에 드는 공간의 하트를 눌러 모아보세요." action="공간 찾기" to="/search" />}
        </div>
      </Modal>
    </>
  );
}
