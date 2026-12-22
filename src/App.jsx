import React, { useState, useRef, useEffect, Suspense } from "react";
import { RefreshCw } from "lucide-react";
import { C } from "./styles/tokens.js";
import { RouterProvider, useRoute, Switch } from "./lib/router.jsx";
import { AppCtx } from "./lib/app-context.jsx";
import { useSpaces } from "./lib/data.js";
import { load, save, remove } from "./lib/store.js";
import { Container, Toast, VerifyNotice } from "./components/ui.jsx";
import { Header } from "./components/Header.jsx";
import { Footer } from "./components/Footer.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import { SearchPage } from "./pages/SearchPage.jsx";
import { DetailPage } from "./pages/DetailPage.jsx";
import { CategoryPage, RegionPage, RegionKindPage } from "./pages/LandingPages.jsx";
import { GuideIndexPage, GuideArticlePage } from "./pages/GuidePages.jsx";
import { CommunityPage, PostPage, UserPostPage, WritePage } from "./pages/CommunityPages.jsx";
import { PlayPage, TastePage, WorldcupPage } from "./pages/PlayPages.jsx";
import { RankingPage, BadgesPage, UserPage } from "./pages/RankingPages.jsx";
import { StandardPage, GlossaryPage, DataPage } from "./pages/ReferencePages.jsx";
import { IntlHome, IntlSearch, IntlSpace, IntlCategory, IntlRegion, IntlAbout, IntlFaq, IntlGuide, IntlHeader, IntlFooter } from "./pages/intl/IntlPages.jsx";
import { RewardLayer } from "./components/game-ui.jsx";
import { gameApi, setGameMember } from "./lib/game.js";
import { langOf } from "./i18n/paths.js";
import { HotDealPage, AboutPage, FaqPage, LegalPage, NotFoundPage } from "./pages/StaticPages.jsx";
import { HostLandingPage } from "./pages/HostLanding.jsx";
import { HostApplyPage } from "./pages/HostApply.jsx";
import { HostCenterPage } from "./pages/HostCenter.jsx";
import { HostGuidePage } from "./pages/HostGuide.jsx";
import { LoginPage, SignupPage, MyPage } from "./pages/AccountPages.jsx";
import { ForgotPage, ResetPage } from "./pages/PasswordPages.jsx";
// 관리자 화면은 별도 파일로 나눠, 일반 방문자는 내려받지 않게 한다
const AdminPage = React.lazy(() => import("./pages/admin/AdminPage.jsx").then((m) => ({ default: m.AdminPage })));
import { trackPage, track } from "./lib/track.js";
import { memberApi } from "./lib/member.js";

/* ------------------------------------------------------------
   PVIT / 프빗 — 라우트 테이블
   ------------------------------------------------------------ */
export const ROUTES = [
  { path: "/", render: () => <HomePage /> },
  { path: "/search", render: () => <SearchPage /> },
  { path: "/space/:id", render: (p) => <DetailPage id={p.id} /> },
  { path: "/category/:slug", render: (p) => <CategoryPage slug={p.slug} /> },
  { path: "/region/:slug", render: (p) => <RegionPage slug={p.slug} /> },
  { path: "/region/:slug/:kind", render: (p) => <RegionKindPage slug={p.slug} kind={p.kind} /> },
  { path: "/guide", render: () => <GuideIndexPage /> },
  { path: "/guide/:slug", render: (p) => <GuideArticlePage slug={p.slug} /> },
  { path: "/hotdeal", render: () => <HotDealPage /> },
  { path: "/community", render: () => <CommunityPage /> },
  { path: "/community/write", render: () => <WritePage /> },
  { path: "/community/post/:id", render: (p) => <UserPostPage id={p.id} /> },
  { path: "/community/:id", render: (p) => <PostPage id={p.id} /> },
  { path: "/play", render: () => <PlayPage /> },
  { path: "/play/test", render: () => <TastePage /> },
  { path: "/play/worldcup", render: () => <WorldcupPage /> },
  { path: "/ranking", render: () => <RankingPage /> },
  { path: "/badges", render: () => <BadgesPage /> },
  { path: "/u/:id", render: (p) => <UserPage id={p.id} /> },
  { path: "/standard", render: () => <StandardPage /> },
  { path: "/glossary", render: () => <GlossaryPage /> },
  { path: "/data", render: () => <DataPage /> },
  ...["en", "zh", "ja"].flatMap((l) => [
    { path: `/${l}`, render: () => <IntlHome lang={l} /> },
    { path: `/${l}/search`, render: () => <IntlSearch lang={l} /> },
    { path: `/${l}/space/:id`, render: (p) => <IntlSpace lang={l} id={p.id} /> },
    { path: `/${l}/category/:slug`, render: (p) => <IntlCategory lang={l} slug={p.slug} /> },
    { path: `/${l}/region/:slug`, render: (p) => <IntlRegion lang={l} slug={p.slug} /> },
    { path: `/${l}/about`, render: () => <IntlAbout lang={l} /> },
    { path: `/${l}/faq`, render: () => <IntlFaq lang={l} /> },
    { path: `/${l}/guide`, render: () => <IntlGuide lang={l} /> },
  ]),
  { path: "/host", render: () => <HostLandingPage /> },
  { path: "/host/apply", render: () => <HostApplyPage /> },
  { path: "/host/center", render: () => <HostCenterPage /> },
  { path: "/host/guide", render: () => <HostGuidePage /> },
  { path: "/about", render: () => <AboutPage /> },
  { path: "/faq", render: () => <FaqPage /> },
  { path: "/terms", render: () => <LegalPage kind="terms" /> },
  { path: "/privacy", render: () => <LegalPage kind="privacy" /> },
  { path: "/login", render: () => <LoginPage /> },
  { path: "/signup", render: () => <SignupPage /> },
  { path: "/forgot", render: () => <ForgotPage /> },
  { path: "/reset", render: () => <ResetPage /> },
  { path: "/mypage", render: () => <MyPage /> },
  { path: "*", render: () => <NotFoundPage /> },
];

function LoadingScreen() {
  return (
    <div id="pvit" style={{ background: C.bg, minHeight: "100vh" }}>
      <div style={{ height: 64, background: "#fff", borderBottom: `1px solid ${C.line}` }} />
      <Container className="py-10">
        <div className="pv-skel" style={{ height: 44, width: "50%", maxWidth: 380 }} />
        <div className="pv-skel" style={{ height: 20, width: "70%", maxWidth: 520, marginTop: 14 }} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" style={{ marginTop: 30 }}>
          {[...Array(8)].map((_, i) => <div key={i} className="pv-skel" style={{ height: 300 }} />)}
        </div>
        <div style={{ textAlign: "center", color: C.sub, fontSize: 13.5, marginTop: 26, display: "flex", justifyContent: "center", alignItems: "center", gap: 8 }}>
          <RefreshCw size={14} className="pv-spin" /> 프라이빗 공간을 불러오는 중…
        </div>
      </Container>
    </div>
  );
}

function Shell({ data }) {
  const { pathname } = useRoute();
  const [toast, setToast] = useState("");
  const [wish, setWish] = useState(() => new Set(load("wish", [])));
  const timer = useRef(null);

  const notify = (m) => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(""), 2600); };
  const toggleWish = (id) => {
    const had = wish.has(id);
    const nx = new Set(wish);
    if (had) { nx.delete(id); notify("찜 목록에서 뺐어요"); } else { nx.add(id); notify("찜 목록에 담았어요 ♥"); }
    save("wish", [...nx]);
    setWish(nx);
    track(had ? "unlike" : "like", { ref: id });
    if (!had) gameApi.act("wish", id);
  };
  // 예전 데모 호스트 센터가 남긴 데이터 정리
  useEffect(() => { ["host-session", "host-state", "applications", "apply-draft"].forEach(remove); }, []);

  // 회원 로그인 상태 (서버 세션 쿠키 기준)
  const [member, setMember] = useState(null);
  const [memberReady, setMemberReady] = useState(false);
  useEffect(() => {
    memberApi.me().then((r) => { if (r.ok) setMember(r.member || null); setMemberReady(true); });
  }, []);
  useEffect(() => { setGameMember(!!member); }, [member]);

  // 페이지 이동마다 방문 기록 + 토스트 정리
  useEffect(() => { setToast(""); trackPage(pathname); }, [pathname]);

  const ctx = { data, wish, toggleWish, notify, member, setMember, memberReady };

  // 관리자 화면은 사이트 머리말·꼬리말 없이 전체 화면으로
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return (
      <AppCtx.Provider value={ctx}>
        <div id="pvit" style={{ background: "#F3F4F8", minHeight: "100vh" }} data-ready="1">
          <Suspense fallback={<div style={{ padding: 80, textAlign: "center", color: C.sub }}>관리자 화면을 불러오는 중…</div>}>
            <AdminPage />
          </Suspense>
          <Toast msg={toast} />
        </div>
      </AppCtx.Provider>
    );
  }

  const lang = langOf(pathname);
  if (lang !== "ko") {
    return (
      <AppCtx.Provider value={ctx}>
        <div id="pvit" style={{ background: C.bg, minHeight: "100vh" }} data-ready="1">
          <IntlHeader lang={lang} />
          <main><Switch routes={ROUTES} pathname={pathname} /></main>
          <IntlFooter lang={lang} />
          <Toast msg={toast} />
        </div>
      </AppCtx.Provider>
    );
  }

  return (
    <AppCtx.Provider value={ctx}>
      <div id="pvit" style={{ background: C.bg, minHeight: "100vh" }} data-ready="1">
        <Header />
        <main>
          {data.isFallback && (
            <Container className="pt-4"><VerifyNotice compact /></Container>
          )}
          <Switch routes={ROUTES} pathname={pathname} />
        </main>
        <Footer />
        <Toast msg={toast} />
        <RewardLayer />
      </div>
    </AppCtx.Provider>
  );
}

/* initialData / initialUrl 은 서버 사전 렌더링에서만 넘어온다. */
export default function App({ initialData, initialUrl }) {
  const { loading, data } = useSpaces(initialData);
  return (
    <RouterProvider initialUrl={initialUrl}>
      {loading || !data ? <LoadingScreen /> : <Shell data={data} />}
    </RouterProvider>
  );
}
