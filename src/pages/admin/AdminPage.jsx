import React, { useEffect, useState } from "react";
import { LayoutDashboard, BarChart3, MapPin, BookOpen, Users, Building2, Inbox, Target, LogOut, RefreshCw, Lock, ExternalLink, Database, KeyRound, CalendarDays, Activity, Trophy, MessagesSquare } from "lucide-react";
import { C } from "../../styles/tokens.js";
import { Link, useRoute } from "../../lib/router.jsx";
import { useApp } from "../../lib/app-context.jsx";
import { useSEO } from "../../lib/seo.jsx";
import { adminApi } from "../../lib/member.js";
import { setOptOut } from "../../lib/track.js";
import { Logo } from "../../components/ui.jsx";
import { DashboardTab, TrafficTab, SpacesTab, ContentTab, MembersTab, SubmissionsTab, KpiTab } from "./sections.jsx";
import { HostsTab } from "./HostsTab.jsx";
import { EngagementTab, CommunityAdminTab, LiveTab } from "./sections2.jsx";

export const TABS = [
  ["dashboard", "KPI 대시보드", LayoutDashboard],
  ["hosts", "입점·호스트 관리", Building2],
  ["live", "실시간·언어·AI", Activity],
  ["traffic", "방문·유입", BarChart3],
  ["spaces", "공간(지점) 성과", MapPin],
  ["content", "콘텐츠·검색", BookOpen],
  ["members", "회원", Users],
  ["engagement", "참여·등급·포인트", Trophy],
  ["community", "커뮤니티 관리", MessagesSquare],
  ["submissions", "접수 관리", Inbox],
  ["kpi", "KPI 정의·목표", Target],
];

/* 한국 시간 기준 날짜 */
export const kstToday = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
export const addDays = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const PRESETS = [
  ["today", "오늘", () => { const t = kstToday(); return [t, t]; }],
  ["yesterday", "어제", () => { const y = addDays(kstToday(), -1); return [y, y]; }],
  ["7d", "최근 7일", () => [addDays(kstToday(), -6), kstToday()]],
  ["30d", "최근 30일", () => [addDays(kstToday(), -29), kstToday()]],
  ["month", "이번 달", () => [kstToday().slice(0, 8) + "01", kstToday()]],
  ["90d", "최근 90일", () => [addDays(kstToday(), -89), kstToday()]],
];

function Setup({ icon: Icon, title, children }) {
  return (
    <div style={{ maxWidth: 620, margin: "60px auto", background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: "30px 28px" }}>
      <div className="flex items-center gap-3" style={{ marginBottom: 14 }}>
        <span style={{ width: 46, height: 46, borderRadius: 10, display: "grid", placeItems: "center", background: C.violetSoft }}><Icon size={22} color={C.violet} /></span>
        <h1 style={{ fontSize: 21, fontWeight: 650, color: C.ink, margin: 0 }}>{title}</h1>
      </div>
      <div className="pv-prose" style={{ fontSize: 14.5 }}>{children}</div>
      <div style={{ marginTop: 16 }}><Link to="/" className="pv-link" style={{ fontSize: 13.5 }}>← 사이트로 돌아가기</Link></div>
    </div>
  );
}

function Login({ onDone }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await adminApi.login(pw);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setOptOut(true); // 관리자 브라우저는 방문 통계에서 제외
    onDone();
  };
  return (
    <form onSubmit={submit} style={{ maxWidth: 400, margin: "90px auto", background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: "32px 28px" }}>
      <div className="flex justify-center" style={{ marginBottom: 16 }}><Logo /></div>
      <h1 style={{ fontSize: 20, fontWeight: 650, color: C.ink, margin: 0, textAlign: "center" }}>관리자 로그인</h1>
      <p style={{ fontSize: 13.5, color: C.sub, textAlign: "center", marginTop: 6 }}>KPI·회원·접수 내역은 관리자만 볼 수 있어요</p>
      <label style={{ display: "block", fontWeight: 595, fontSize: 13.5, color: C.ink, margin: "18px 0 7px" }}>관리자 비밀번호</label>
      <input className="pv-input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
      {err && <div role="alert" style={{ fontSize: 13, color: C.coral, fontWeight: 540, marginTop: 8 }}>{err}</div>}
      <button className="pv-btn pv-primary w-full" disabled={busy || !pw} style={{ padding: 13, borderRadius: 7, fontSize: 15, marginTop: 14 }}><Lock size={15} /> {busy ? "확인 중…" : "들어가기"}</button>
    </form>
  );
}

export function AdminPage() {
  const { data } = useApp();
  const { query, navigate } = useRoute();
  const [status, setStatus] = useState(null);
  useSEO({ title: "관리자", description: "PVIT 관리자", path: "/admin", noindex: true });

  const check = () => adminApi.status().then((r) => setStatus(r.ok ? r : { error: r.error || "관리자 API에 연결하지 못했어요" }));
  useEffect(() => { check(); }, []);

  const tab = TABS.find((t) => t[0] === query.tab) ? query.tab : "dashboard";
  const preset = PRESETS.find((p) => p[0] === query.range) || (query.from && query.to ? null : PRESETS[2]);
  const [from, to] = preset ? preset[2]() : [query.from, query.to];
  const go = (patch) => navigate({ path: "/admin", query: { tab, range: preset ? preset[0] : undefined, from: preset ? undefined : from, to: preset ? undefined : to, ...patch } }, { keepScroll: true });
  const [reloadKey, setReloadKey] = useState(0);
  const [badge, setBadge] = useState({});
  useEffect(() => { if (status?.authed) adminApi.get("badge").then((r) => r.ok && setBadge(r)); }, [status?.authed, tab, reloadKey]);
  const count = { hosts: (badge.review || 0) + (badge.deals || 0), submissions: badge.subs || 0 };

  if (!status) return <div style={{ padding: 80, textAlign: "center", color: C.sub }}><RefreshCw size={18} className="pv-spin" style={{ display: "inline" }} /> 확인 중…</div>;
  if (status.error) return <Setup icon={Database} title="관리자 API에 연결하지 못했어요"><p>{status.error}</p><p>배포 직후라면 1~2분 뒤 새로고침해 보세요.</p></Setup>;
  if (!status.db) return (
    <Setup icon={Database} title="데이터베이스 연결이 필요해요">
      <p>방문·회원·접수 데이터를 저장할 Cloudflare D1 데이터베이스가 아직 연결되지 않았습니다.</p>
      <ol>
        <li>Cloudflare 대시보드 → <strong>Storage & databases → D1</strong> → <strong>Create</strong> → 이름 <code>pvit-db</code></li>
        <li><strong>Workers & Pages → pvit-web → Settings → Bindings → Add → D1 database</strong></li>
        <li>Variable name <code>DB</code>, Database <code>pvit-db</code> → 저장</li>
        <li>Deployments 에서 최신 배포를 <strong>Retry deployment</strong> (또는 깃허브에 새로 반영)</li>
      </ol>
      <p>표는 첫 접속 때 자동으로 만들어집니다.</p>
    </Setup>
  );
  if (!status.password) return (
    <Setup icon={KeyRound} title="관리자 비밀번호를 정해 주세요">
      <p>데이터베이스는 연결됐습니다. 관리자 화면을 잠글 비밀번호만 정하면 됩니다. 비밀번호는 Cloudflare 에만 저장되고 코드·깃허브에는 남지 않습니다.</p>
      <ol>
        <li>Cloudflare 대시보드 → <strong>Workers & Pages → pvit-web → Settings → Variables and Secrets</strong></li>
        <li><strong>Add</strong> → Type <strong>Secret</strong>, Variable name <code>ADMIN_PASSWORD</code>, Value 에 원하는 비밀번호 (12자 이상 권장) → 저장</li>
        <li>Deployments 에서 최신 배포를 <strong>Retry deployment</strong></li>
        <li>1~2분 뒤 이 페이지를 새로고침하면 로그인 화면이 나옵니다</li>
      </ol>
    </Setup>
  );
  if (!status.authed) return <Login onDone={check} />;

  const logout = async () => { await adminApi.logout(); check(); };
  const Section = { dashboard: DashboardTab, hosts: HostsTab, live: LiveTab, traffic: TrafficTab, spaces: SpacesTab, content: ContentTab, members: MembersTab, engagement: EngagementTab, community: CommunityAdminTab, submissions: SubmissionsTab, kpi: KpiTab }[tab];

  return (
    <div className="lg:flex pv-backoffice" style={{ minHeight: "100vh" }}>
      {/* 왼쪽 메뉴 */}
      <aside className="lg:w-60 lg:flex-shrink-0" style={{ background: "#fff", borderRight: `1px solid ${C.line}` }}>
        <div className="lg:sticky lg:top-0" style={{ padding: "23px 16px", maxHeight: "100dvh", overflowY: "auto" }}>
          <div className="flex items-center justify-between lg:block">
            <div className="flex items-center gap-2"><Logo size={19} /><span style={{ fontSize: 11.5, fontWeight: 650, color: C.violet, background: C.violetSoft, padding: "3px 8px", borderRadius: 999 }}>ADMIN</span></div>
            <div className="flex gap-1 lg:hidden">
              <a href="/" target="_blank" rel="noreferrer" className="pv-btn pv-ghost" style={{ padding: "7px 10px", borderRadius: 9, fontSize: 12 }}><ExternalLink size={13} /></a>
              <button className="pv-btn pv-ghost" style={{ padding: "7px 10px", borderRadius: 9, fontSize: 12 }} onClick={logout} aria-label="로그아웃"><LogOut size={13} /></button>
            </div>
          </div>
          <nav className="flex lg:flex-col gap-1" style={{ marginTop: 16, overflowX: "auto", paddingBottom: 4 }} aria-label="관리자 메뉴">
            {TABS.map(([id, label, I]) => (
              <button key={id} onClick={() => go({ tab: id, page: undefined })} className="pv-btn" style={{ justifyContent: "flex-start", flexShrink: 0, background: tab === id ? "#5542dc" : "transparent", color: tab === id ? "#fff" : C.text, padding: "10px 12px", borderRadius: 7, fontSize: 13.5 }}>
                <I size={16} /> {label}
                {count[id] > 0 && <span style={{ marginLeft: "auto", background: C.coral, color: "#fff", fontSize: 11, fontWeight: 650, padding: "1px 7px", borderRadius: 999 }}>{count[id]}</span>}
              </button>
            ))}
          </nav>
          <div className="hidden lg:block" style={{ borderTop: `1px solid ${C.line}`, marginTop: 16, paddingTop: 14 }}>
            <a href="/" target="_blank" rel="noreferrer" className="pv-btn" style={{ justifyContent: "flex-start", width: "100%", background: "transparent", color: C.sub, padding: "8px 12px", fontSize: 13 }}><ExternalLink size={14} /> 사이트 보기</a>
            <button onClick={logout} className="pv-btn" style={{ justifyContent: "flex-start", width: "100%", background: "transparent", color: C.sub, padding: "8px 12px", fontSize: 13 }}><LogOut size={14} /> 로그아웃</button>
            <div style={{ fontSize: 11.5, color: C.sub, padding: "10px 12px 0", lineHeight: 1.6 }}>이 브라우저는 방문 통계에서 제외돼요.</div>
          </div>
        </div>
      </aside>

      <main style={{ flex: 1, minWidth: 0, padding: "20px clamp(14px, 3vw, 30px) 60px" }}>
        <h1 style={{ fontSize: 26, letterSpacing: "-.03em", fontWeight: 655, color: C.ink, margin: "6px 0 20px" }}>{TABS.find((t) => t[0] === tab)[1]}</h1>
        {/* 필터는 한 줄, 아래 모든 수치에 같이 적용 */}
        {!["kpi", "community", "hosts", "submissions"].includes(tab) && (
          <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 16 }}>
            <CalendarDays size={16} color={C.sub} />
            {PRESETS.map(([id, label]) => (
              <button key={id} className={`pv-chip ${preset && preset[0] === id ? "on" : ""}`} style={{ padding: "6px 12px", fontSize: 13 }} onClick={() => go({ range: id, from: undefined, to: undefined, page: undefined })}>{label}</button>
            ))}
            <span className="flex items-center gap-1" style={{ marginLeft: 4 }}>
              <input type="date" className="pv-input" style={{ padding: "6px 8px", fontSize: 13, width: 140 }} value={from} max={to} onChange={(e) => e.target.value && go({ range: undefined, from: e.target.value, to })} aria-label="시작일" />
              <span style={{ color: C.sub }}>~</span>
              <input type="date" className="pv-input" style={{ padding: "6px 8px", fontSize: 13, width: 140 }} value={to} min={from} max={kstToday()} onChange={(e) => e.target.value && go({ range: undefined, from, to: e.target.value })} aria-label="종료일" />
            </span>
            <button className="pv-btn pv-ghost" style={{ padding: "7px 12px", borderRadius: 10, fontSize: 13, marginLeft: "auto" }} onClick={() => setReloadKey((k) => k + 1)}><RefreshCw size={14} /> 새로고침</button>
          </div>
        )}
        <Section key={tab + reloadKey} from={from} to={to} data={data} query={query} go={go} />
      </main>
    </div>
  );
}
