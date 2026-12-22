import React, { useState, useEffect } from "react";
import { CalendarDays, Building2, ChevronRight, UserRound, LogIn, UserPlus, Heart, LogOut, Check, Info, Save } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { useSEO } from "../lib/seo.jsx";
import { memberApi } from "../lib/member.js";
import { track } from "../lib/track.js";
import { Container, Field, CheckRow, Empty } from "../components/ui.jsx";
import { SpaceCard } from "../components/SpaceCard.jsx";
import { MyGame } from "../components/MyGame.jsx";
import { emitReward } from "../lib/game.js";
import { BookingBadge } from "../components/host-ui.jsx";

const card = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 22, padding: "clamp(22px, 4vw, 32px)" };

function sessionSource() {
  try { return JSON.parse(window.localStorage.getItem("pvit:ses") || "{}").src || ""; } catch { return ""; }
}
function nextPath(query, fallback = "/mypage") {
  const n = query.next || "";
  return n.startsWith("/") && !n.startsWith("//") ? n : fallback;
}

/* ---------- 로그인 ---------- */
export function LoginPage() {
  const { setMember, notify, member } = useApp();
  const { navigate, query } = useRoute();
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useSEO({ title: "로그인", description: "프빗 회원 로그인", path: "/login", noindex: true });
  useEffect(() => { if (member) navigate(nextPath(query), { replace: true }); }, [member]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await memberApi.login(f);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setMember(r.member);
    notify(`${r.member.nickname}님, 반가워요`);
    navigate(nextPath(query));
  };

  return (
    <Container className="py-14">
      <form onSubmit={submit} style={{ ...card, maxWidth: 440, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <span style={{ width: 52, height: 52, borderRadius: 16, display: "grid", placeItems: "center", background: C.violetSoft, margin: "0 auto 12px" }}><LogIn size={24} color={C.violet} /></span>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: C.ink, margin: 0 }}>로그인</h1>
          <p style={{ fontSize: 14, color: C.sub, marginTop: 6 }}>찜한 공간과 관심 지역 소식을 이어서 받아보세요</p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Field label="이메일"><input className="pv-input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
          <Field label="비밀번호"><input className="pv-input" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></Field>
          {err && <div role="alert" style={{ fontSize: 13, color: C.coral, fontWeight: 700 }}>{err}</div>}
          <button className="pv-btn pv-primary" disabled={busy} style={{ padding: 14, borderRadius: 12, fontSize: 15 }}>{busy ? "확인 중…" : "로그인"}</button>
        </div>
        <div style={{ textAlign: "center", fontSize: 13.5, color: C.sub, marginTop: 18 }}>
          아직 회원이 아니신가요? <Link to="/signup" query={query.next ? { next: query.next } : undefined} className="pv-link">회원가입</Link>
        </div>
        <div style={{ textAlign: "center", fontSize: 13.5, marginTop: 8 }}><Link to="/forgot" className="pv-link">비밀번호를 잊었어요</Link></div>
      </form>
    </Container>
  );
}

/* ---------- 회원가입 ---------- */
export function SignupPage() {
  const { data, setMember, notify, member } = useApp();
  const { navigate, query } = useRoute();
  const regions = Object.keys(data.regionCount).sort((a, b) => data.regionCount[b] - data.regionCount[a]);
  const [f, setF] = useState({ email: "", password: "", password2: "", nickname: "", region: "", interests: [], agree: false, marketing: false });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  useSEO({ title: "회원가입", description: "프빗 회원가입 — 찜한 공간 저장, 관심 지역 핫딜 소식", path: "/signup", noindex: true });
  useEffect(() => { if (member) navigate(nextPath(query), { replace: true }); }, [member]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggleInterest = (c) => setF({ ...f, interests: f.interests.includes(c) ? f.interests.filter((x) => x !== c) : [...f.interests, c] });

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!/^\S+@\S+\.\S+$/.test(f.email)) v.email = "이메일 형식을 확인해 주세요";
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/[0-9]/.test(f.password)) v.password = "영문과 숫자를 섞어 8자 이상으로 만들어 주세요";
    if (f.password !== f.password2) v.password2 = "비밀번호가 서로 달라요";
    if (f.nickname.trim().length < 2) v.nickname = "닉네임은 2자 이상이어야 해요";
    if (!f.agree) v.agree = "필수 항목에 동의해 주세요";
    setErr(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    const r = await memberApi.signup({ email: f.email, password: f.password, nickname: f.nickname.trim(), region: f.region, interests: f.interests.join(","), agree: f.agree, marketing: f.marketing, src: sessionSource() });
    setBusy(false);
    if (!r.ok) return setErr(r.field ? { [r.field]: r.error } : { form: r.error });
    track("signup");
    setMember(r.member);
    if (r.game) emitReward(r.game, "회원가입 환영");
    notify(`가입을 환영해요, ${r.member.nickname}님!`);
    navigate(nextPath(query));
  };

  return (
    <Container className="py-12">
      <form onSubmit={submit} style={{ ...card, maxWidth: 560, margin: "0 auto" }} noValidate>
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <span style={{ width: 52, height: 52, borderRadius: 16, display: "grid", placeItems: "center", background: C.violetSoft, margin: "0 auto 12px" }}><UserPlus size={24} color={C.violet} /></span>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: C.ink, margin: 0 }}>회원가입</h1>
          <p style={{ fontSize: 14, color: C.sub, marginTop: 6, lineHeight: 1.6 }}>가입하면 관심 지역의 새 공간과 핫딜 소식을 먼저 받아볼 수 있어요.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="이메일" required error={err.email} full><input className={`pv-input ${err.email ? "err" : ""}`} type="email" autoComplete="email" value={f.email} onChange={set("email")} /></Field>
          <Field label="비밀번호" required hint="영문+숫자 8자 이상" error={err.password}><input className={`pv-input ${err.password ? "err" : ""}`} type="password" autoComplete="new-password" value={f.password} onChange={set("password")} /></Field>
          <Field label="비밀번호 확인" required error={err.password2}><input className={`pv-input ${err.password2 ? "err" : ""}`} type="password" autoComplete="new-password" value={f.password2} onChange={set("password2")} /></Field>
          <Field label="닉네임" required error={err.nickname}><input className={`pv-input ${err.nickname ? "err" : ""}`} maxLength={20} value={f.nickname} onChange={set("nickname")} placeholder="커뮤니티에 보일 이름" /></Field>
          <Field label="관심 지역" hint="선택">
            <select className="pv-select" value={f.region} onChange={set("region")}>
              <option value="">선택 안 함</option>
              {regions.map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="관심 있는 공간" hint="선택 · 여러 개" full>
            <div className="flex flex-wrap gap-1.5">
              {data.cat1List.map((c) => (
                <button key={c} type="button" className={`pv-chip ${f.interests.includes(c) ? "on" : ""}`} onClick={() => toggleInterest(c)}>{c}</button>
              ))}
            </div>
          </Field>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 20 }}>
          <CheckRow on={f.agree} onChange={(v) => setF({ ...f, agree: v })} required label="이용약관과 개인정보 수집·이용에 동의합니다" desc="이메일·닉네임·비밀번호(암호화 저장)·선택 항목을 회원 관리 목적으로 탈퇴 시까지 보관합니다." />
          <CheckRow on={f.marketing} onChange={(v) => setF({ ...f, marketing: v })} label="핫딜·새 공간 소식 받기 (선택)" desc="관심 지역의 할인·이벤트 소식을 이메일로 보내드려요. 언제든 마이페이지에서 끌 수 있어요." />
          <div style={{ fontSize: 12, color: C.sub }}><Link to="/terms" className="pv-link" style={{ fontSize: 12 }}>이용약관</Link> · <Link to="/privacy" className="pv-link" style={{ fontSize: 12 }}>개인정보처리방침</Link></div>
          {err.agree && <div style={{ fontSize: 13, color: C.coral, fontWeight: 700 }}>{err.agree}</div>}
        </div>
        {err.form && <div role="alert" style={{ fontSize: 13.5, color: C.coral, fontWeight: 700, marginTop: 14 }}>{err.form}</div>}
        <button className="pv-btn pv-primary w-full" disabled={busy} style={{ padding: 15, borderRadius: 13, fontSize: 15.5, marginTop: 20 }}>{busy ? "가입 처리 중…" : "가입하기"}</button>
        <div style={{ textAlign: "center", fontSize: 13.5, color: C.sub, marginTop: 16 }}>
          이미 회원이신가요? <Link to="/login" query={query.next ? { next: query.next } : undefined} className="pv-link">로그인</Link>
        </div>
        <div style={{ textAlign: "center", fontSize: 13.5, color: C.sub, marginTop: 8 }}>공간을 운영하신다면 <Link to="/host/apply" className="pv-link">호스트로 시작하기</Link></div>
      </form>
    </Container>
  );
}

/* 내가 보낸 예약 요청 */
function MyBookings() {
  const [list, setList] = useState([]);
  useEffect(() => { memberApi.bookings().then((r) => r.ok && setList(r.list)); }, []);
  if (!list.length) return null;
  return (
    <section style={{ ...card, marginBottom: 16 }}>
      <h2 style={{ fontSize: 17, fontWeight: 900, color: C.ink, margin: "0 0 6px" }} className="flex items-center gap-2"><CalendarDays size={17} color={C.violet} /> 예약 요청 {list.length}건</h2>
      {list.map((b, i) => (
        <div key={b.id} style={{ padding: "12px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
          <div className="flex items-start justify-between gap-3">
            <div style={{ minWidth: 0 }}>
              <Link to={`/space/${b.space_id}`} style={{ fontWeight: 800, fontSize: 15, color: C.ink, textDecoration: "none" }}>{b.space_name}</Link>
              <div style={{ fontSize: 13.5, color: C.sub, marginTop: 2 }}>{b.date} {b.start} · {b.hours}시간 · {b.people}명</div>
            </div>
            {b.status === "req" ? <span className="pv-status req">답변 대기</span> : <BookingBadge s={b.status} />}
          </div>
          {b.reply && <div style={{ background: C.bg, borderRadius: 11, padding: "9px 12px", fontSize: 13.5, color: C.text, marginTop: 8, lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><b>호스트 안내</b>{"\n"}{b.reply}</div>}
        </div>
      ))}
    </section>
  );
}

/* ---------- 마이페이지 ---------- */
export function MyPage() {
  const { data, member, setMember, memberReady, wish, notify } = useApp();
  const { navigate } = useRoute();
  const [f, setF] = useState(null);
  const [del, setDel] = useState({ open: false, password: "", err: "" });
  useSEO({ title: "마이페이지", description: "프빗 마이페이지", path: "/mypage", noindex: true });

  useEffect(() => { if (memberReady && !member) navigate({ path: "/login", query: { next: "/mypage" } }, { replace: true }); }, [memberReady, member]);
  useEffect(() => { if (member) setF({ nickname: member.nickname, region: member.region, interests: member.interests ? member.interests.split(",") : [], marketing: member.marketing }); }, [member]);
  if (!member || !f) return <Container className="py-20" />;

  const regions = Object.keys(data.regionCount).sort((a, b) => data.regionCount[b] - data.regionCount[a]);
  const liked = [...wish].map((id) => data.byId[id]).filter(Boolean);
  const joined = new Date(member.createdAt).toLocaleDateString("ko-KR");

  const save = async () => {
    const r = await memberApi.update({ ...f, interests: f.interests.join(",") });
    if (!r.ok) return notify(r.error);
    setMember(r.member);
    notify("저장했어요");
  };
  const logout = async () => { await memberApi.logout(); setMember(null); notify("로그아웃했어요"); navigate("/"); };
  const remove = async () => {
    const r = await memberApi.remove({ password: del.password });
    if (!r.ok) return setDel({ ...del, err: r.error });
    setMember(null); notify("탈퇴 처리됐어요. 그동안 이용해 주셔서 감사합니다."); navigate("/");
  };

  return (
    <Container className="py-10">
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <div className="flex items-center justify-between flex-wrap gap-3" style={{ marginBottom: 18 }}>
          <div className="flex items-center gap-3">
            <span style={{ width: 52, height: 52, borderRadius: 999, display: "grid", placeItems: "center", background: C.violetSoft }}><UserRound size={24} color={C.violet} /></span>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 900, color: C.ink, margin: 0 }}>{member.nickname}님</h1>
              <div style={{ fontSize: 13, color: C.sub, marginTop: 2 }}>{member.email} · {joined} 가입</div>
            </div>
          </div>
          <button className="pv-btn pv-ghost" style={{ padding: "10px 16px", borderRadius: 11, fontSize: 13.5 }} onClick={logout}><LogOut size={14} /> 로그아웃</button>
        </div>

        {member.host && (
          <Link to="/host/center" className="flex items-center justify-between gap-3" style={{ ...card, padding: "16px 20px", marginBottom: 16, textDecoration: "none" }}>
            <span className="flex items-center gap-3" style={{ fontWeight: 900, fontSize: 15.5, color: C.ink }}><Building2 size={19} color={C.violet} /> 호스트 센터 <span style={{ fontWeight: 500, fontSize: 13.5, color: C.sub }}>내 공간과 예약 요청 관리</span></span>
            <ChevronRight size={18} color={C.sub} />
          </Link>
        )}
        <MyBookings />
        <MyGame />

        <section style={{ ...card, marginBottom: 16 }}>
          <h2 style={{ fontSize: 17, fontWeight: 900, color: C.ink, margin: "0 0 14px" }} className="flex items-center gap-2"><Heart size={17} color={C.coral} /> 찜한 공간 {liked.length}곳</h2>
          {liked.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{liked.map((s) => <SpaceCard key={s.id} space={s} compact />)}</div>
          ) : <Empty icon={Heart} title="아직 찜한 공간이 없어요" desc="마음에 드는 공간의 하트를 눌러 모아두세요." action="공간 둘러보기" to="/search" />}
          <div style={{ fontSize: 12, color: C.sub, marginTop: 10, display: "flex", gap: 6 }}><Info size={13} style={{ flexShrink: 0, marginTop: 1 }} /> 찜 목록은 지금 쓰는 기기에 저장돼요.</div>
        </section>

        <section style={{ ...card, marginBottom: 16 }}>
          <h2 style={{ fontSize: 17, fontWeight: 900, color: C.ink, margin: "0 0 14px" }}>내 정보</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="닉네임"><input className="pv-input" maxLength={20} value={f.nickname} onChange={(e) => setF({ ...f, nickname: e.target.value })} /></Field>
            <Field label="관심 지역">
              <select className="pv-select" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })}>
                <option value="">선택 안 함</option>
                {regions.map((r) => <option key={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="관심 있는 공간" full>
              <div className="flex flex-wrap gap-1.5">
                {data.cat1List.map((c) => (
                  <button key={c} type="button" className={`pv-chip ${f.interests.includes(c) ? "on" : ""}`} onClick={() => setF({ ...f, interests: f.interests.includes(c) ? f.interests.filter((x) => x !== c) : [...f.interests, c] })}>{c}</button>
                ))}
              </div>
            </Field>
          </div>
          <div style={{ marginTop: 14 }}>
            <CheckRow on={!!f.marketing} onChange={(v) => setF({ ...f, marketing: v })} label="핫딜·새 공간 소식 받기" desc="관심 지역의 할인·이벤트 소식을 이메일로 받아요." />
          </div>
          <button className="pv-btn pv-primary" style={{ padding: "12px 22px", borderRadius: 12, fontSize: 14.5, marginTop: 16 }} onClick={save}><Save size={15} /> 저장</button>
        </section>

        <section style={{ ...card }}>
          <h2 style={{ fontSize: 15, fontWeight: 900, color: C.ink, margin: "0 0 8px" }}>회원 탈퇴</h2>
          <p style={{ fontSize: 13.5, color: C.sub, lineHeight: 1.6, margin: 0 }}>탈퇴하면 회원 정보가 바로 삭제되고, 방문 기록에서도 회원 번호가 지워집니다.{member.host && " 등록한 공간과 사진도 함께 삭제되고 사이트에서 내려갑니다."}</p>
          {del.open ? (
            <div className="flex flex-wrap items-end gap-2" style={{ marginTop: 12 }}>
              <Field label="비밀번호 확인" error={del.err}><input className="pv-input" type="password" autoComplete="current-password" value={del.password} onChange={(e) => setDel({ ...del, password: e.target.value, err: "" })} style={{ width: 240 }} /></Field>
              <button className="pv-btn pv-ghost" style={{ padding: "12px 16px", borderRadius: 11, fontSize: 13.5, color: C.coral }} onClick={remove}><Check size={14} /> 탈퇴 확정</button>
              <button className="pv-btn" style={{ padding: "12px 12px", borderRadius: 11, fontSize: 13.5, background: "transparent", color: C.sub }} onClick={() => setDel({ open: false, password: "", err: "" })}>취소</button>
            </div>
          ) : (
            <button className="pv-link" style={{ fontSize: 13, color: C.sub, marginTop: 10 }} onClick={() => setDel({ ...del, open: true })}>탈퇴하기</button>
          )}
        </section>
      </div>
    </Container>
  );
}
