import React, { useState, useEffect, useCallback } from "react";
import { Home, Building2, CalendarDays, Flame, Star, Settings, Plus, Pencil, ExternalLink, Trash2, Phone, MessageSquare, Copy, CheckCircle2, XCircle, ArrowRight, Loader2, CloudOff, RefreshCw, BookOpen, LogOut, Image as ImageIcon, Clock, Bell } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { useSEO } from "../lib/seo.jsx";
import { memberApi } from "../lib/member.js";
import { Container, Modal } from "../components/ui.jsx";
import { F, SpaceBadge, BookingBadge, ExposureLinks } from "../components/host-ui.jsx";
import { HostAuth } from "../components/HostAuth.jsx";
import { hostApi, photoUrl, smsUrl, isPhoneDevice } from "../lib/host.js";
import { priceText, capText, wonText, GOOD_PHOTOS, channelsOf } from "../lib/host-model.js";

const TABS = [["home", "홈", Home], ["spaces", "내 공간", Building2], ["bookings", "예약", CalendarDays], ["deals", "핫딜", Flame], ["reviews", "후기", Star], ["settings", "설정", Settings]];
const DAY = ["일", "월", "화", "수", "목", "금", "토"];
const dayText = (d) => { const [, m, x] = d.split("-").map(Number); return `${m}월 ${x}일(${DAY[new Date(d + "T00:00:00").getDay()]})`; };
const ago = (ms) => { const m = Math.floor((Date.now() - ms) / 60000); return m < 1 ? "방금" : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`; };
const btn = { padding: "10px 15px", borderRadius: 8, fontSize: 13.5 };

export function HostCenterPage() {
  const { member, memberReady, notify, setMember } = useApp();
  const { query, navigate } = useRoute();
  const tab = TABS.some((t) => t[0] === query.tab) ? query.tab : "home";
  const [r, setR] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useSEO({ title: "호스트 센터", description: "내 공간, 예약 요청, 핫딜, 후기를 관리하는 프빗 호스트 센터", path: "/host/center", noindex: true });

  const load = useCallback(async () => {
    setLoading(true);
    const x = await hostApi.me();
    setLoading(false);
    if (!x.ok) { if (x.code === "login") setMember(null); else setError(x.error); return; }
    setError(""); setR(x);
  }, []);
  useEffect(() => { if (member) load(); else setR(null); }, [member?.id]);
  // 다른 앱을 보다가 돌아오면 새 예약이 있는지 다시 확인
  useEffect(() => {
    const f = () => document.visibilityState === "visible" && member && load();
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [member?.id]);

  if (!memberReady) return <Container className="py-20"><Loader2 size={22} className="pv-spin" color={C.sub} style={{ margin: "0 auto" }} /></Container>;
  if (!member) return (
    <Container className="pv-host-workspace">
      <div className="pv-host-entrance pv-host-signin">
        <div className="pv-host-intro">
          <div className="pv-host-kicker">HOST CENTER</div>
          <h1>호스트 센터</h1>
          <p>공간을 등록할 때 사용한 이메일로 로그인하세요. 예약 요청과 후기, 공간 정보를 한곳에서 관리할 수 있습니다.</p>
          <img src="/pvit/editorial6.webp" alt="" />
        </div>
        <div className="pv-host-auth-panel">
          <HostAuth first="login" />
        </div>
      </div>
    </Container>
  );
  if (error && !r) return (
    <Container className="py-16"><div style={{ textAlign: "center" }}><CloudOff size={28} color={C.sub} style={{ margin: "0 auto 10px" }} /><div style={{ fontWeight: 600, color: C.ink }}>{error}</div><button className="pv-btn pv-primary" style={{ ...btn, marginTop: 14 }} onClick={load}>다시 시도</button></div></Container>
  );
  if (!r) return <Container className="py-10"><div className="pv-skel" style={{ height: 40, width: 220 }} /><div className="pv-skel" style={{ height: 220, marginTop: 16 }} /></Container>;

  const waiting = r.bookings.filter((b) => b.status === "req").length;
  const go = (t) => navigate({ path: "/host/center", query: { tab: t } });
  const props = { r, load, notify, go, member };
  const None = r.spaces.length === 0;

  return (
    <Container className="pv-host-workspace pv-host-center">
      <div className="pv-host-kicker">PVIT FOR HOSTS</div>
      <div className="flex items-center justify-between gap-3 flex-wrap" style={{ margin: "12px 0 22px" }}>
        <h1 style={{ fontSize: "clamp(24px, 4vw, 32px)", fontWeight: 620, color: C.ink, margin: 0, letterSpacing: "-0.02em" }}>호스트 센터</h1>
        <div className="flex gap-2">
          <button className="pv-btn pv-ghost" style={{ padding: "9px 12px", borderRadius: 8, fontSize: 13 }} onClick={load} aria-label="새로고침"><RefreshCw size={15} className={loading ? "pv-spin" : ""} /></button>
          <Link to="/host/apply" query={{ new: 1 }} className="pv-btn pv-primary" style={{ padding: "9px 15px", borderRadius: 8, fontSize: 13.5 }}><Plus size={15} /> 공간 등록</Link>
        </div>
      </div>

      <nav aria-label="호스트 센터 메뉴" className="pv-host-tabs">
        {TABS.map(([id, label, I]) => (
          <button key={id} onClick={() => go(id)} aria-current={tab === id ? "page" : undefined}>
            <I size={16} className="hidden sm:block" /> {label}
            {id === "bookings" && waiting > 0 && <span style={{ background: C.coral, color: "#fff", fontSize: 11, fontWeight: 630, padding: "1px 7px", borderRadius: 999 }}>{waiting}</span>}
          </button>
        ))}
      </nav>

      {!None && tab === "home" && (
        <div className="pv-host-overview">
          {[
            ["bookings", "대기 중인 예약", waiting],
            ["spaces", "노출 중인 공간", r.spaces.filter((s) => s.status === "live" && s.open).length],
            ["reviews", "답글 없는 후기", r.reviews.filter((x) => !x.reply).length],
          ].map(([id, label, count]) => (
            <button type="button" key={id} onClick={() => go(id)}>
              <span>{label}</span>
              <strong>{count}<ArrowRight size={16} /></strong>
            </button>
          ))}
        </div>
      )}
      {None && tab !== "settings" ? <FirstTime /> : (
        <>
          {tab === "home" && <HomeTab {...props} />}
          {tab === "spaces" && <SpacesTab {...props} />}
          {tab === "bookings" && <BookingsTab {...props} />}
          {tab === "deals" && <DealsTab {...props} />}
          {tab === "reviews" && <ReviewsTab {...props} />}
        </>
      )}
      {tab === "settings" && <SettingsTab {...props} />}
    </Container>
  );
}

const Card = ({ title, action, children, style }) => (
  <section className="pv-host-dashboard-card" style={style}>
    {title && <div className="flex items-center justify-between gap-3" style={{ marginBottom: 10 }}><h2 style={{ fontSize: 16.5, fontWeight: 630, color: C.ink, margin: 0 }}>{title}</h2>{action}</div>}
    {children}
  </section>
);
const Blank = ({ children }) => <div style={{ fontSize: 14, color: C.sub, padding: "10px 0", lineHeight: 1.6 }}>{children}</div>;

function FirstTime() {
  return (
    <Card style={{ textAlign: "center", padding: "44px 20px" }}>
      <Building2 size={32} color={C.violet} style={{ margin: "0 auto 12px" }} />
      <h2 style={{ fontSize: 19, fontWeight: 630, color: C.ink, margin: 0 }}>첫 공간을 등록해 보세요</h2>
      <p style={{ fontSize: 14.5, color: C.sub, lineHeight: 1.7, margin: "8px 0 18px" }}>기본 정보, 요금, 사진만 넣으면 바로 사이트에 올라가요.<br />등록과 기본 노출은 무료이고, 심사를 기다리지 않아도 됩니다.</p>
      <Link to="/host/apply" className="pv-btn pv-primary" style={{ padding: "14px 26px", borderRadius: 8, fontSize: 15.5 }}>공간 등록 시작하기 <ArrowRight size={16} /></Link>
    </Card>
  );
}

/* ---------- 홈: 지금 할 일부터 ---------- */
function HomeTab({ r, load, notify, go }) {
  const { navigate } = useRoute();
  const wait = r.bookings.filter((b) => b.status === "req");
  const next = r.bookings.filter((b) => b.status === "ok" && b.date >= r.today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const todo = [];
  r.spaces.forEach((s) => {
    const edit = () => navigate({ path: "/host/apply", query: { id: s.id } });
    const n = s.data.name || "이름 없는 공간";
    if (s.status === "fix") todo.push([n, "보완 요청이 왔어요", "보완하기", edit, true]);
    else if (s.status === "draft") todo.push([n, "아직 등록을 마치지 않았어요", "이어서 쓰기", edit]);
    else if (s.status === "live" && s.note) todo.push([n, "운영팀 안내가 있어요", "확인하기", () => go("spaces"), true]);
    else if (s.status === "live" && s.photos.length < GOOD_PHOTOS) todo.push([n, `사진이 ${s.photos.length}장이에요. ${GOOD_PHOTOS}장 이상을 권해요`, "사진 추가", edit]);
  });
  r.reviews.filter((x) => !x.reply).slice(0, 1).forEach(() => todo.push(["새 후기", `답글을 기다리는 후기가 ${r.reviews.filter((x) => !x.reply).length}개 있어요`, "답글 쓰기", () => go("reviews")]));
  const review = r.spaces.filter((s) => s.status === "review");
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      <Card title={wait.length ? `답을 기다리는 예약 요청 ${wait.length}건` : "예약 요청"} action={r.bookings.length > 0 && <button className="pv-link" style={{ fontSize: 13 }} onClick={() => go("bookings")}>전체 보기</button>}>
        {wait.length ? wait.slice(0, 5).map((b) => <BookingRow key={b.id} b={b} load={load} notify={notify} r={r} />) : <Blank>새 요청이 없어요. 요청이 들어오면 여기에 가장 먼저 보여요.</Blank>}
      </Card>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {todo.length > 0 && (
          <Card title="할 일">
            {todo.slice(0, 6).map(([name, text, cta, on, hot], i) => (
              <div key={i} className="flex items-center justify-between gap-3" style={{ padding: "11px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
                <div style={{ minWidth: 0 }}><div className="pv-clamp1" style={{ fontWeight: 600, fontSize: 14.5, color: C.ink }}>{name}</div><div style={{ fontSize: 13, color: hot ? C.coral : C.sub, fontWeight: hot ? 700 : 500, marginTop: 2 }}>{text}</div></div>
                <button className={`pv-btn ${hot ? "pv-primary" : "pv-ghost"}`} style={{ ...btn, flexShrink: 0 }} onClick={on}>{cta}</button>
              </div>
            ))}
          </Card>
        )}
        {review.length > 0 && (
          <Card title="확인 중인 공간">
            {review.map((s) => <div key={s.id} className="flex items-center justify-between gap-3" style={{ padding: "8px 0" }}><span style={{ fontWeight: 600, fontSize: 14.5, color: C.ink }}>{s.data.name}</span><SpaceBadge s={s.status} /></div>)}
            <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.6, marginTop: 4 }}>이미 프빗에 있던 공간이라 본인 공간이 맞는지 확인하고 있어요. 영업일 기준 1~2일 안에 알려드려요.</div>
          </Card>
        )}
        <Card title="다가오는 예약">
          {next.length ? next.slice(0, 5).map((b, i) => (
            <div key={b.id} className="flex items-center justify-between gap-3" style={{ padding: "10px 0", borderTop: i ? `1px solid ${C.line}` : "none", fontSize: 14 }}>
              <div style={{ minWidth: 0 }}><b style={{ color: C.ink }}>{dayText(b.date)} {b.start}</b> <span style={{ color: C.sub }}>{b.hours}시간 · {b.people}명</span><div className="pv-clamp1" style={{ fontSize: 13, color: C.sub, marginTop: 2 }}>{b.space_name} · {b.name}</div></div>
              <a href={`tel:${b.phone.replace(/[^0-9+]/g, "")}`} className="pv-btn pv-ghost" style={{ ...btn, padding: "9px 12px" }} aria-label={`${b.name}님에게 전화`}><Phone size={14} /></a>
            </div>
          )) : <Blank>확정된 예약이 없어요.</Blank>}
        </Card>
        <Link to="/host/guide" className="pv-link flex items-center gap-1.5" style={{ fontSize: 13.5, padding: "0 4px" }}><BookOpen size={15} /> 문의를 늘리는 사진·요금표 작성법</Link>
      </div>
    </div>
  );
}

/* ---------- 내 공간 ---------- */
function SpacesTab({ r, load, notify }) {
  const { navigate } = useRoute();
  const [busy, setBusy] = useState("");
  const toggle = async (s) => {
    setBusy(s.id);
    const x = await hostApi.open(s.id, !s.open);
    setBusy("");
    if (!x.ok) return notify(x.error);
    notify(s.open ? "사이트에서 잠시 내렸어요" : "다시 노출해요");
    load();
  };
  const del = async (s) => {
    if (!window.confirm(`'${s.data.name || "이 신청서"}'을(를) 삭제할까요?\n올린 사진과 내용이 모두 지워지고 되돌릴 수 없어요.`)) return;
    const x = await hostApi.remove(s.id);
    if (!x.ok) return notify(x.error);
    notify("삭제했어요"); load();
  };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      {r.spaces.map((s) => {
        const d = s.data, live = s.status === "live";
        return (
          <Card key={s.id} style={{ padding: 0, overflow: "hidden" }}>
            <div className="flex gap-3" style={{ padding: 16 }}>
              <div style={{ width: 104, height: 84, borderRadius: 8, overflow: "hidden", background: C.bg, flexShrink: 0, display: "grid", placeItems: "center" }}>
                {s.photos[0] ? <img src={photoUrl(s.photos[0], true)} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <ImageIcon size={22} color="#B8BDCE" />}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <SpaceBadge s={live && !s.open ? "paused" : s.status} />
                <div className="pv-clamp1" style={{ fontWeight: 630, fontSize: 16.5, color: C.ink, marginTop: 5 }}>{d.name || "이름 없는 공간"}</div>
                <div className="pv-clamp1" style={{ fontSize: 13, color: C.sub, marginTop: 2 }}>{[d.c3, [d.sido, d.sigungu].filter(Boolean).join(" ")].filter(Boolean).join(" · ") || "작성 중인 신청서"}</div>
                {d.weekday && <div className="pv-clamp1" style={{ fontSize: 13, color: C.text, fontWeight: 555, marginTop: 2 }}>{priceText(d)} · {capText(d)}</div>}
              </div>
            </div>
            {s.note && (s.status === "fix" || s.status === "rejected" || live || s.status === "paused") && (
              <div style={{ margin: "0 16px 14px", background: "#FFF4F6", borderRadius: 8, padding: "11px 13px", fontSize: 13.5, color: C.text, lineHeight: 1.6 }}><b style={{ color: C.coral }}>{s.status === "fix" ? "보완 요청" : "안내"}</b><div style={{ whiteSpace: "pre-wrap" }}>{s.note}</div></div>
            )}
            {live && (
              <div style={{ margin: "0 16px 12px", fontSize: 13, color: C.sub, lineHeight: 1.55 }}>
                <b style={{ color: C.text }}>문의 받는 방법</b>{" "}{channelsOf(d).map((c) => c.name + (c.id === d.main ? " (맨 위)" : "")).join(" · ") || "없음"}
              </div>
            )}
            {live && s.open && (
              <details style={{ margin: "0 16px 14px", border: `1px solid ${C.line}`, borderRadius: 8, padding: "0 13px" }}>
                <summary style={{ cursor: "pointer", fontSize: 13.5, fontWeight: 600, color: C.violet, padding: "11px 0" }}>우리 공간이 보이는 곳 · 주소 복사</summary>
                <ExposureLinks pid={s.publicId} d={d} notify={notify} />
              </details>
            )}
            <div className="flex flex-wrap items-center gap-2" style={{ padding: "0 16px 16px" }}>
              {s.status !== "rejected" && <button className={`pv-btn ${["fix", "draft"].includes(s.status) ? "pv-primary" : "pv-ghost"}`} style={btn} onClick={() => navigate({ path: "/host/apply", query: { id: s.id } })}><Pencil size={14} /> {s.status === "fix" ? "보완하기" : s.status === "draft" ? "이어서 쓰기" : "수정하기"}</button>}
              {live && s.open && <Link to={`/space/${s.publicId}`} className="pv-btn pv-ghost" style={btn}><ExternalLink size={14} /> 사이트에서 보기</Link>}
              <button className="pv-btn" style={{ ...btn, background: "transparent", color: C.sub, marginLeft: "auto", padding: "10px 8px" }} onClick={() => del(s)} aria-label={`${d.name || "신청서"} 삭제`}><Trash2 size={15} /></button>
            </div>
            {live && (
              <div className="flex items-center justify-between gap-3" style={{ borderTop: `1px solid ${C.line}`, background: C.bg, padding: "12px 16px" }}>
                <span style={{ fontSize: 13.5, color: C.text }}><b>사이트 노출</b> <span style={{ color: C.sub }}>{s.open ? "손님에게 보이고 있어요" : "숨겨져 있어요 (휴업·공사 중일 때)"}</span></span>
                <button className={`pv-switch ${s.open ? "on" : ""}`} disabled={busy === s.id} role="switch" aria-checked={s.open} aria-label="사이트 노출" onClick={() => toggle(s)} />
              </div>
            )}
          </Card>
        );
      })}
      <Link to="/host/apply" query={{ new: 1 }} className="pv-btn pv-ghost" style={{ padding: 18, borderRadius: 10, fontSize: 14.5, borderStyle: "dashed" }}><Plus size={16} /> 다른 지점·공간 등록</Link>
    </div>
  );
}

/* ---------- 예약 ---------- */
const message = (b, ok, note) => ok
  ? `[${b.space_name}] ${b.name}님, 예약이 확정됐습니다.\n\n일시: ${dayText(b.date)} ${b.start}부터 ${b.hours}시간\n인원: ${b.people}명${note ? `\n\n${note}` : ""}\n\n감사합니다.`
  : `[${b.space_name}] ${b.name}님, 문의해 주셔서 감사합니다. 아쉽지만 ${dayText(b.date)} ${b.start} 예약은 어렵습니다.${note ? `\n\n${note}` : ""}\n\n다음에 꼭 모시겠습니다.`;

function BookingRow({ b, load, notify, r }) {
  const [act, setAct] = useState(null);
  return (
    <div style={{ padding: "14px 0", borderTop: `1px solid ${C.line}` }}>
      <div className="flex items-start justify-between gap-3">
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 630, fontSize: 15.5, color: C.ink }}>{dayText(b.date)} {b.start} <span style={{ fontWeight: 555, color: C.text }}>· {b.hours}시간 · {b.people}명</span></div>
          <div style={{ fontSize: 13.5, color: C.sub, marginTop: 3, lineHeight: 1.55 }}>{b.name} · {b.phone}{b.purpose ? ` · ${b.purpose}` : ""}<br />{b.space_name} · {ago(b.created)}</div>
        </div>
        <BookingBadge s={b.status} />
      </div>
      {b.memo && <div style={{ background: C.bg, borderRadius: 8, padding: "9px 12px", fontSize: 13.5, color: C.text, marginTop: 9, lineHeight: 1.55, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{b.memo}</div>}
      <div className="flex flex-wrap gap-2" style={{ marginTop: 11 }}>
        {b.status === "req" && <><button className="pv-btn pv-primary" style={btn} onClick={() => setAct("ok")}><CheckCircle2 size={14} /> 확정하기</button><button className="pv-btn pv-ghost" style={btn} onClick={() => setAct("cancel")}><XCircle size={14} /> 거절</button></>}
        {b.status === "ok" && b.date <= r.today && <button className="pv-btn pv-primary" style={btn} onClick={async () => { const x = await hostApi.booking(b.id, "done"); notify(x.ok ? "이용 완료로 바꿨어요" : x.error); load(); }}><CheckCircle2 size={14} /> 이용 완료</button>}
        {b.status === "ok" && <button className="pv-btn pv-ghost" style={btn} onClick={() => setAct("cancel")}>예약 취소</button>}
        <a href={`tel:${b.phone.replace(/[^0-9+]/g, "")}`} className="pv-btn pv-ghost" style={btn}><Phone size={14} /> 전화</a>
      </div>
      {act && <Answer b={b} ok={act === "ok"} close={() => setAct(null)} load={load} notify={notify} />}
    </div>
  );
}

/* 확정·거절 → 고객에게 보낼 문자까지 한 번에 */
function Answer({ b, ok, close, load, notify }) {
  const key = "pvit:host-note";
  const [note, setNote] = useState(() => { try { return ok ? localStorage.getItem(key) || "" : ""; } catch { return ""; } });
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const text = message(b, ok, note.trim());
  const save = async () => {
    setBusy(true);
    const x = await hostApi.booking(b.id, ok ? "ok" : "cancel", note.trim());
    setBusy(false);
    if (!x.ok) return notify(x.error);
    if (ok) try { localStorage.setItem(key, note.trim()); } catch { /* 저장 안 돼도 무방 */ }
    setDone(true);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text); notify("문구를 복사했어요"); } catch { notify("복사하지 못했어요. 문구를 길게 눌러 복사해 주세요."); } };
  const end = () => { close(); if (done) load(); };
  return (
    <Modal open onClose={end} title={done ? "고객에게 알려주세요" : ok ? "예약 확정" : "예약 거절"} width={480}>
      {!done ? (
        <>
          <div style={{ background: C.bg, borderRadius: 8, padding: "11px 14px", fontSize: 14, color: C.text, lineHeight: 1.6, marginBottom: 14 }}><b>{dayText(b.date)} {b.start}</b> · {b.hours}시간 · {b.people}명<br />{b.name} · {b.phone}</div>
          <F id="ans" label={ok ? "고객에게 전할 말" : "거절 이유"} opt hint={ok ? "입금 계좌, 금액, 입장 방법을 적어두면 다음 예약에도 그대로 불러와요" : "예: 이미 예약된 시간이에요. 다른 시간은 가능합니다."}>
            <textarea id="ans" className="pv-textarea" rows={4} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </F>
          <button className="pv-btn pv-primary w-full" disabled={busy} style={{ padding: 14, borderRadius: 8, fontSize: 15, marginTop: 14 }} onClick={save}>{busy ? "처리 중…" : ok ? "확정하기" : "거절하기"}</button>
        </>
      ) : (
        <>
          <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6, margin: "0 0 10px" }}>{ok ? "예약이 확정됐어요." : "거절 처리했어요."} 아래 문자를 고객에게 보내면 끝나요.</p>
          <div style={{ background: C.bg, borderRadius: 8, padding: 14, fontSize: 14, lineHeight: 1.65, color: C.text, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{text}</div>
          <div className="grid grid-cols-2 gap-2" style={{ marginTop: 12 }}>
            {isPhoneDevice() && <a href={smsUrl(b.phone, text)} className="pv-btn pv-primary col-span-2" style={{ padding: 14, borderRadius: 8, fontSize: 15 }}><MessageSquare size={16} /> 문자 보내기</a>}
            <button className={`pv-btn ${isPhoneDevice() ? "pv-ghost" : "pv-primary"}`} style={{ padding: 13, borderRadius: 8, fontSize: 14 }} onClick={copy}><Copy size={15} /> 문구 복사</button>
            <button className="pv-btn pv-ghost" style={{ padding: 13, borderRadius: 8, fontSize: 14 }} onClick={end}>닫기</button>
          </div>
        </>
      )}
    </Modal>
  );
}

function BookingsTab({ r, load, notify }) {
  const [f, setF] = useState(r.bookings.some((b) => b.status === "req") ? "req" : "all");
  const list = r.bookings.filter((b) => f === "all" || b.status === f);
  const n = (s) => r.bookings.filter((b) => s === "all" || b.status === s).length;
  return (
    <Card>
      <div className="flex gap-1.5" style={{ overflowX: "auto", paddingBottom: 8 }}>
        {[["req", "확인 필요"], ["ok", "확정"], ["done", "이용 완료"], ["cancel", "거절·취소"], ["all", "전체"]].map(([v, l]) => <button key={v} className={`pv-chip ${f === v ? "on" : ""}`} style={{ flexShrink: 0 }} onClick={() => setF(v)}>{l} <span style={{ opacity: 0.65 }}>{n(v)}</span></button>)}
      </div>
      {list.length ? list.map((b) => <BookingRow key={b.id} b={b} load={load} notify={notify} r={r} />) : <Blank>해당하는 예약이 없어요.</Blank>}
      <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.6, marginTop: 12, borderTop: `1px solid ${C.line}`, paddingTop: 12 }}>결제는 지금 쓰시는 방식(계좌이체, 현장, 네이버예약) 그대로 고객에게 안내해 주세요. 지금은 프빗 수수료가 없어요.</div>
    </Card>
  );
}

/* ---------- 핫딜 ---------- */
const DEAL = { review: ["확인 중", "req"], live: ["진행 중", "ok"], ended: ["종료", "cancel"], rejected: ["반려", "hot"] };
function DealsTab({ r, load, notify }) {
  const live = r.spaces.filter((s) => s.status === "live");
  const blank = { space: live[0]?.id || "", title: "평일 낮 할인", from: r.today, to: "", cond: "", original: "", sale: "" };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: undefined }); };
  const won = (k) => (e) => { setF({ ...f, [k]: e.target.value.replace(/[^0-9]/g, "").slice(0, 8) }); setErr({ ...err, [k]: undefined }); };
  const rate = f.original && f.sale && Number(f.sale) < Number(f.original) ? Math.round((1 - f.sale / f.original) * 100) : 0;
  const name = (id) => r.spaces.find((s) => s.id === id)?.data.name || "";
  const send = async () => {
    const e = {};
    if (!f.to || f.to < f.from) e.to = "종료일을 골라주세요";
    if (!Number(f.original)) e.original = "정상가를 적어주세요";
    if (!rate) e.sale = "정상가보다 낮은 할인가를 적어주세요";
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const x = await hostApi.deal(f);
    setBusy(false);
    if (!x.ok) return notify(x.error);
    notify("핫딜을 신청했어요. 확인 후 핫딜 페이지에 올라가요");
    setF({ ...blank, space: f.space }); load();
  };
  if (!live.length) return <Card><Blank>공간을 등록해 노출되면 핫딜을 올릴 수 있어요. 비는 평일 낮이나 당일 시간을 할인가로 채우는 용도로 쓰시면 좋습니다.</Blank></Card>;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      <Card title="핫딜 올리기">
        <div className="grid grid-cols-2 gap-3">
          <F id="dspace" label="공간" full><select id="dspace" className="pv-select" value={f.space} onChange={set("space")}>{live.map((s) => <option key={s.id} value={s.id}>{s.data.name}</option>)}</select></F>
          <F id="dtitle" label="이름" full><input id="dtitle" className="pv-input" maxLength={40} value={f.title} onChange={set("title")} /></F>
          <F id="dfrom" label="시작일"><input id="dfrom" type="date" min={r.today} className="pv-input" value={f.from} onChange={set("from")} /></F>
          <F id="dto" label="종료일" error={err.to}><input id="dto" type="date" min={f.from} className="pv-input" value={f.to} onChange={set("to")} /></F>
          <F id="dorg" label="정상가(원)" error={err.original}><input id="dorg" inputMode="numeric" className="pv-input" value={f.original && Number(f.original).toLocaleString()} onChange={won("original")} placeholder="60,000" /></F>
          <F id="dsale" label="할인가(원)" error={err.sale} hint={rate ? `${rate}% 할인` : ""}><input id="dsale" inputMode="numeric" className="pv-input" value={f.sale && Number(f.sale).toLocaleString()} onChange={won("sale")} placeholder="39,000" /></F>
          <F id="dcond" label="이용 조건" opt full><input id="dcond" className="pv-input" maxLength={120} placeholder="예: 평일 10~17시, 2시간 기준" value={f.cond} onChange={set("cond")} /></F>
        </div>
        <button className="pv-btn pv-primary w-full" disabled={busy} style={{ padding: 14, borderRadius: 8, fontSize: 15, marginTop: 16 }} onClick={send}><Flame size={16} /> {busy ? "보내는 중…" : "핫딜 신청"}</button>
      </Card>
      <Card title="내 핫딜">
        {r.deals.length ? r.deals.map((d, i) => {
          const [label, cls] = DEAL[d.status === "live" && d.date_to < r.today ? "ended" : d.status];
          return (
            <div key={d.id} className="flex items-start justify-between gap-3" style={{ padding: "12px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
              <div style={{ minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 14.5, color: C.ink }}>{d.title}</div><div style={{ fontSize: 13, color: C.sub, marginTop: 3, lineHeight: 1.55 }}>{name(d.space_id)}<br />{d.date_from} ~ {d.date_to}<br /><s>{wonText(d.original)}</s> → <b style={{ color: C.coral }}>{wonText(d.sale)}</b></div>{d.note && <div style={{ fontSize: 13, color: C.coral, marginTop: 3 }}>{d.note}</div>}</div>
              <div style={{ textAlign: "right", flexShrink: 0 }}><span className={`pv-status ${cls}`}>{label}</span>{["review", "live"].includes(d.status) && d.date_to >= r.today && <div><button className="pv-link" style={{ fontSize: 12.5, color: C.sub, marginTop: 8 }} onClick={async () => { const x = await hostApi.dealEnd(d.id); notify(x.ok ? "핫딜을 내렸어요" : x.error); load(); }}>내리기</button></div>}</div>
            </div>
          );
        }) : <Blank>아직 올린 핫딜이 없어요.</Blank>}
      </Card>
    </div>
  );
}

/* ---------- 후기 ---------- */
function ReviewsTab({ r, load, notify }) {
  const [edit, setEdit] = useState({});
  const name = (pid) => r.spaces.find((s) => s.publicId === pid)?.data.name || "";
  const send = async (id) => {
    const x = await hostApi.reply(id, edit[id]);
    if (!x.ok) return notify(x.error);
    notify("답글을 저장했어요"); setEdit({ ...edit, [id]: undefined }); load();
  };
  return (
    <Card>
      {r.reviews.length ? r.reviews.map((x, i) => (
        <div key={x.id} style={{ padding: "14px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
          <div style={{ fontSize: 13, color: C.sub }}><b style={{ color: "#B57E00" }}>★ {x.rating}</b> · {x.nickname || "탈퇴한 회원"} · {name(x.space_id)} · {ago(x.created)}</div>
          <div style={{ fontSize: 14.5, color: C.text, lineHeight: 1.7, marginTop: 6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{x.body}</div>
          {edit[x.id] === undefined ? (x.reply
            ? <div style={{ background: C.violetSoft, borderRadius: 8, padding: "10px 13px", marginTop: 9, fontSize: 14, lineHeight: 1.6 }}><b style={{ color: C.violet }}>내 답글</b> <button className="pv-link" style={{ fontSize: 12.5, marginLeft: 6 }} onClick={() => setEdit({ ...edit, [x.id]: x.reply })}>고치기</button><div style={{ whiteSpace: "pre-wrap" }}>{x.reply}</div></div>
            : <button className="pv-btn pv-ghost" style={{ ...btn, marginTop: 10 }} onClick={() => setEdit({ ...edit, [x.id]: "" })}><MessageSquare size={14} /> 답글 쓰기</button>)
            : <div style={{ marginTop: 9 }}><textarea className="pv-textarea" rows={3} maxLength={500} aria-label="답글" autoFocus value={edit[x.id]} onChange={(e) => setEdit({ ...edit, [x.id]: e.target.value })} /><div className="flex gap-2" style={{ marginTop: 6 }}><button className="pv-btn pv-primary" style={btn} disabled={!edit[x.id].trim()} onClick={() => send(x.id)}>저장</button><button className="pv-btn pv-ghost" style={btn} onClick={() => setEdit({ ...edit, [x.id]: undefined })}>취소</button></div></div>}
        </div>
      )) : <Blank>아직 후기가 없어요. 이용이 끝난 손님에게 프빗 후기를 부탁해 보세요. 후기가 올라오면 여기서 답글을 달 수 있어요.</Blank>}
    </Card>
  );
}

/* ---------- 설정 ---------- */
function SettingsTab({ r, member, notify }) {
  const { setMember } = useApp();
  const { navigate } = useRoute();
  const logout = async () => { await memberApi.logout(); setMember(null); notify("로그아웃했어요"); navigate("/host"); };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 640 }}>
      <Card title="계정">
        <div style={{ fontSize: 14.5, color: C.ink, fontWeight: 555 }}>{member.email}</div>
        <div style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>닉네임 변경과 회원 탈퇴는 마이페이지에서 할 수 있어요. 탈퇴하면 등록한 공간과 사진도 함께 삭제됩니다.</div>
        <div className="flex gap-2 flex-wrap" style={{ marginTop: 13 }}><Link to="/mypage" className="pv-btn pv-ghost" style={btn}>마이페이지</Link><button className="pv-btn pv-ghost" style={btn} onClick={logout}><LogOut size={14} /> 로그아웃</button></div>
      </Card>
      <Card title="알림 받는 법">
        <div className="flex items-start gap-2.5" style={{ fontSize: 14, color: C.text, lineHeight: 1.65 }}><Bell size={16} color={C.violet} style={{ flexShrink: 0, marginTop: 3 }} />
          <span>{r.mail ? <>새 예약 요청과 등록 안내를 <b>{member.email}</b>로 보내드려요. 메일이 안 보이면 스팸함을 확인해 주세요. 예약 요청 알림은 '내 공간 → 수정하기 → 사진·문의'에서 공간마다 끄고 켤 수 있어요.</> : "새 예약 요청은 호스트 센터 첫 화면에 표시돼요. 하루에 한두 번 들러서 확인해 주세요. 이메일 알림은 준비하고 있어요."}</span>
        </div>
      </Card>
      <Card title="도움이 필요하신가요?">
        <div style={{ fontSize: 14, color: C.sub, lineHeight: 1.65 }}>등록이 막히거나 궁금한 점이 있으면 문의를 남겨주세요. 확인하고 연락드릴게요.</div>
        <Link to="/host" query={{ section: "ads" }} className="pv-btn pv-ghost" style={{ ...btn, marginTop: 12 }}>문의하기</Link>
      </Card>
    </div>
  );
}
