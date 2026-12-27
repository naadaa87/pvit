import React, { useEffect, useMemo, useState } from "react";
import { CalendarCheck, Gift, Trophy, Sparkles, Target, Swords, ChevronRight, Share2, RotateCcw, Flame, Crown, LogIn } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { useSEO, ld } from "../lib/seo.jsx";
import { kindSlug } from "../lib/data.js";
import { gameApi, emitReward } from "../lib/game.js";
import { track } from "../lib/track.js";
import { ACTIONS, ROULETTE, fmtP, LEVELS, BADGES } from "../content/game.js";
import { TYPES, QUESTIONS, scoreTest } from "../content/play.js";
import { Container, Breadcrumb, CategoryIcon } from "../components/ui.jsx";
import { SpaceCard } from "../components/SpaceCard.jsx";
import { LevelBar, LevelChip, Nick } from "../components/game-ui.jsx";

const card = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 10, padding: 20 };

function useGameMe() {
  const { member } = useApp();
  const [me, setMe] = useState(null);
  const reload = () => { if (member) gameApi.me().then((r) => r.ok && !r.guest && setMe(r)); };
  useEffect(() => { reload(); }, [member]);
  return [me, reload, setMe];
}

function GuestBox({ text = "로그인하면 포인트가 쌓이고 등급이 올라가요." }) {
  return (
    <div style={{ ...card, background: "#f8f8fa", display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 220 }}>
        <div style={{ fontWeight: 650, fontSize: 16, color: C.ink }}>가입하면 바로 100P</div>
        <div style={{ fontSize: 13.5, color: C.sub, marginTop: 4 }}>{text}</div>
      </div>
      <Link to="/signup" className="pv-btn pv-primary" style={{ padding: "11px 18px", borderRadius: 7 }}>회원가입</Link>
      <Link to="/login" className="pv-btn pv-ghost" style={{ padding: "11px 16px", borderRadius: 7 }}><LogIn size={15} /> 로그인</Link>
    </div>
  );
}

/* ---------- 놀이터 허브 ---------- */
export function PlayPage() {
  const { member, notify } = useApp();
  const [me, reload, setMe] = useGameMe();
  const [top, setTop] = useState([]);
  useEffect(() => { gameApi.ranking("week", "points").then((r) => r.ok && setTop(r.list.slice(0, 5))); }, []);

  useSEO({
    title: "프빗 놀이터 — 출석 체크·룰렛·취향 테스트·공간 월드컵",
    description: "매일 출석하고 룰렛 돌리고, 프라이빗 취향 테스트와 공간 월드컵으로 나에게 맞는 공간을 찾아보세요. 활동할수록 포인트가 쌓이고 등급과 뱃지가 올라갑니다.",
    path: "/play",
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "놀이터", path: "/play" }])],
  });

  const doCheckin = async () => {
    if (!member) return notify("로그인하고 출석해 주세요");
    const r = await gameApi.checkin();
    if (!r.ok) return notify(r.error || "출석하지 못했어요");
    track("checkin", { value: r.streak });
    notify(`출석 완료! ${r.streak}일째 연속이에요`);
    reload();
  };
  const claim = async () => {
    const r = await gameApi.mission();
    if (!r.ok) return notify(r.error);
    reload();
  };
  const t = me?.today;
  const p = me?.profile;

  return (
    <div>
      <section className="pv-leisure">
        <Container className="py-10 sm:py-14">
          <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "놀이터" }]} />
          <div className="pv-eyeline">PVIT Club</div>
          <h1 style={{ fontSize: "clamp(28px,5vw,42px)", fontWeight: 650, color: C.ink, margin: "10px 0 0", letterSpacing: "-0.03em" }}>프빗 놀이터</h1>
          <p style={{ color: C.sub, fontSize: 15.5, marginTop: 10, maxWidth: 620, lineHeight: 1.65 }}>
            출석하고, 룰렛 돌리고, 취향 테스트로 내게 맞는 공간을 찾아보세요. 활동할 때마다 포인트(P)가 쌓이고 등급과 뱃지가 올라갑니다.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" style={{ marginTop: 26 }}>
            {/* 내 상태 */}
            <div className="lg:col-span-2" style={card}>
              {member && p ? (
                <>
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <div style={{ fontSize: 13, color: C.sub, fontWeight: 540 }}>{member.nickname}님의 오늘</div>
                      <div className="flex items-center gap-2" style={{ marginTop: 6 }}>
                        <span style={{ fontSize: 30, fontWeight: 650, color: C.ink }}>{fmtP(p.points)}</span>
                        <LevelChip level={p.level} />
                      </div>
                    </div>
                    <div className="flex gap-4" style={{ fontSize: 13, color: C.sub }}>
                      <div><div style={{ fontWeight: 650, fontSize: 20, color: C.coral }}><Flame size={16} style={{ display: "inline", marginTop: -3 }} /> {p.streak}일</div>연속 출석</div>
                      <div><div style={{ fontWeight: 650, fontSize: 20, color: C.ink }}>{me.rank}위</div>전체 랭킹</div>
                      <div><div style={{ fontWeight: 650, fontSize: 20, color: C.violet }}>+{t?.earned || 0}</div>오늘 획득</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 16 }}><LevelBar points={p.points} /></div>
                  <div className="flex flex-wrap gap-2" style={{ marginTop: 18 }}>
                    <button onClick={doCheckin} disabled={t?.checked} className="pv-btn pv-primary" style={{ padding: "12px 18px", borderRadius: 7, opacity: t?.checked ? 0.55 : 1 }}>
                      <CalendarCheck size={16} /> {t?.checked ? "오늘 출석 완료" : "출석 체크 +10P"}
                    </button>
                    <Link to="/mypage" className="pv-btn pv-ghost" style={{ padding: "12px 16px", borderRadius: 7 }}>포인트 내역</Link>
                    <Link to="/badges" className="pv-btn pv-ghost" style={{ padding: "12px 16px", borderRadius: 7 }}>내 뱃지 {p.badges.length}개</Link>
                  </div>
                </>
              ) : member ? (
                <div style={{ color: C.sub, fontSize: 14 }}>불러오는 중… (서버 연결이 안 되면 잠시 후 다시 시도해 주세요)</div>
              ) : (
                <>
                  <GuestBox />
                  <div style={{ fontSize: 13, fontWeight: 595, color: C.ink, margin: "18px 0 10px" }}>활동하면 올라가는 7단계 등급</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {LEVELS.map((l) => (
                      <div key={l.lv} style={{ border: `1px solid ${C.line}`, borderTop: `3px solid ${l.color}`, borderRadius: 7, padding: "8px 10px" }}>
                        <div style={{ fontSize: 12, fontWeight: 650, color: l.color }}>Lv.{l.lv}</div>
                        <div style={{ fontSize: 13.5, fontWeight: 595, color: C.ink }}>{l.name}</div>
                        <div style={{ fontSize: 11.5, color: C.sub }}>{l.min.toLocaleString()}P~</div>
                      </div>
                    ))}
                    <Link to="/badges" style={{ border: `1px dashed ${C.line}`, borderRadius: 7, padding: "8px 10px", textDecoration: "none", display: "grid", placeItems: "center", fontSize: 12.5, fontWeight: 595, color: C.violet }}>뱃지 {BADGES.length}종 보기 →</Link>
                  </div>
                </>
              )}
            </div>
            {/* 오늘의 미션 */}
            <div style={card}>
              <div className="flex items-center gap-2" style={{ fontWeight: 650, fontSize: 16 }}><Target size={18} color={C.violet} /> 오늘의 미션</div>
              <div style={{ fontSize: 12.5, color: C.sub, marginTop: 4 }}>3개를 모두 하면 보너스 {ACTIONS.mission.pts}P</div>
              <ul style={{ listStyle: "none", padding: 0, margin: "14px 0 0" }}>
                {(t?.missions || [{ label: "출석 체크하기", need: 1, have: 0 }, { label: "공간 3곳 둘러보기", need: 3, have: 0 }, { label: "글·댓글·후기 중 하나 남기기", need: 1, have: 0 }]).map((m) => (
                  <li key={m.label} className="flex items-center justify-between" style={{ padding: "9px 0", borderBottom: `1px dashed ${C.line}`, fontSize: 14 }}>
                    <span style={{ color: m.done ? C.sub : C.text, textDecoration: m.done ? "line-through" : "none" }}>{m.done ? "✅" : "⬜"} {m.label}</span>
                    <span style={{ fontWeight: 595, color: m.done ? C.green : C.sub, fontSize: 12.5 }}>{m.have}/{m.need}</span>
                  </li>
                ))}
              </ul>
              <button onClick={claim} disabled={!t || t.missionClaimed || !t.missions.every((m) => m.done)} className="pv-btn pv-primary w-full" style={{ marginTop: 14, padding: 12, borderRadius: 7, opacity: !t || t.missionClaimed || !t.missions.every((m) => m.done) ? 0.5 : 1 }}>
                <Gift size={16} /> {t?.missionClaimed ? "오늘 보상 받음" : "보상 받기"}
              </button>
            </div>
          </div>
        </Container>
      </section>

      <Container className="py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Roulette me={me} onDone={(r) => { setMe((x) => x ? { ...x, today: { ...x.today, rouletted: true, roulettePts: r.pts } } : x); reload(); }} />
          <Link to="/play/test" className="pv-card" style={{ ...card, textDecoration: "none", display: "block", background: "#f8f8fa" }}>
            <img className="pv-leisure-poster" src="/pvit/editorial0.webp" alt="" loading="lazy" />
            <div style={{ fontWeight: 650, fontSize: 19, color: C.ink, marginTop: 10 }}>프라이빗 취향 테스트</div>
            <div style={{ fontSize: 13.5, color: C.sub, marginTop: 6, lineHeight: 1.6 }}>질문 7개로 알아보는 나의 프라이빗 유형. 8가지 결과마다 어울리는 공간을 골라 드려요.</div>
            <div className="flex items-center gap-1" style={{ marginTop: 16, color: C.coral, fontWeight: 650, fontSize: 14 }}>테스트 시작 <ChevronRight size={16} /> <span style={{ marginLeft: "auto", color: C.sub, fontWeight: 540, fontSize: 12.5 }}>첫 완료 +{ACTIONS.quiz.pts}P</span></div>
          </Link>
          <Link to="/play/worldcup" className="pv-card" style={{ ...card, textDecoration: "none", display: "block", background: "#f8f8fa" }}>
            <img className="pv-leisure-poster" src="/pvit/editorial3.webp" alt="" loading="lazy" />
            <div style={{ fontWeight: 650, fontSize: 19, color: C.ink, marginTop: 10 }}>프라이빗 공간 월드컵</div>
            <div style={{ fontSize: 13.5, color: C.sub, marginTop: 6, lineHeight: 1.6 }}>16강부터 결승까지, 둘 중 더 끌리는 공간을 고르다 보면 지금 가장 가고 싶은 곳이 남아요.</div>
            <div className="flex items-center gap-1" style={{ marginTop: 16, color: C.google, fontWeight: 650, fontSize: 14 }}>월드컵 시작 <ChevronRight size={16} /> <span style={{ marginLeft: "auto", color: C.sub, fontWeight: 540, fontSize: 12.5 }}>하루 1회 +{ACTIONS.worldcup.pts}P</span></div>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" style={{ marginTop: 16 }}>
          <div style={card}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2" style={{ fontWeight: 650, fontSize: 16 }}><Trophy size={18} color={C.gold} /> 이번 주 랭킹</div>
              <Link to="/ranking" className="pv-link" style={{ fontSize: 13 }}>전체 보기</Link>
            </div>
            {top.length ? (
              <ol style={{ listStyle: "none", padding: 0, margin: "12px 0 0" }}>
                {top.map((r) => (
                  <li key={r.uid} className="flex items-center gap-3" style={{ padding: "10px 0", borderBottom: `1px solid ${C.line}` }}>
                    <span style={{ width: 26, textAlign: "center", fontWeight: 650, color: r.rank <= 3 ? C.gold : C.sub }}>{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</span>
                    <Nick uid={r.uid} nickname={r.nickname} level={r.level} title={r.title} />
                    <span style={{ marginLeft: "auto", fontWeight: 650, color: C.violet }}>{fmtP(r.score)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <div style={{ fontSize: 13.5, color: C.sub, marginTop: 14, lineHeight: 1.6 }}>아직 이번 주 랭킹이 비어 있어요. 오늘 출석하면 1위로 시작할 수 있어요.</div>
            )}
          </div>
          <div style={card}>
            <div className="flex items-center gap-2" style={{ fontWeight: 650, fontSize: 16 }}><Sparkles size={18} color={C.violet} /> 포인트 얻는 법</div>
            <div className="grid grid-cols-2 gap-x-4" style={{ marginTop: 10, fontSize: 13.5 }}>
              {[
                ["출석 체크", "10P · 매일"], ["7일·30일 연속 출석", "+50P · +300P"], ["글쓰기", "20P · 하루 5회"], ["정성 글(300자+)", "+10P"],
                ["댓글", "5P · 하루 20회"], ["공간 후기", "30P · 공간당 1회"], ["공감 받기", "2P · 하루 50회"], ["예약 요청", "50P · 하루 3회"],
                ["공간 둘러보기", "1P · 하루 20곳"], ["가이드 읽기", "5P · 편당 1회"], ["공유하기", "3P · 하루 5회"], ["오늘의 룰렛", "1~100P · 하루 1회"],
              ].map(([a, b]) => (
                <div key={a} className="flex justify-between" style={{ padding: "8px 0", borderBottom: `1px solid ${C.line}` }}>
                  <span style={{ color: C.text }}>{a}</span><span style={{ color: C.sub, fontWeight: 540 }}>{b}</span>
                </div>
              ))}
            </div>
            <Link to="/badges" className="pv-link" style={{ display: "inline-block", marginTop: 12, fontSize: 13 }}>등급·뱃지 전체 보기 →</Link>
          </div>
        </div>
      </Container>
    </div>
  );
}

/* ---------- 룰렛 ---------- */
const WHEEL_COLORS = ["#6D5BFF", "#302E48", "#6458AB", "#38344F", "#5D4FE3", "#393656", "#74679E", "#27233E"];
function Roulette({ me, onDone }) {
  const { member, notify } = useApp();
  const [deg, setDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const done = me?.today?.rouletted;
  const n = ROULETTE.length, seg = 360 / n;
  const grad = ROULETTE.map((_, i) => `${WHEEL_COLORS[i]} ${i * seg}deg ${(i + 1) * seg}deg`).join(", ");

  const spin = async () => {
    if (!member) return notify("로그인하고 룰렛을 돌려 주세요");
    if (spinning || done) return;
    setSpinning(true); setResult(null);
    const r = await gameApi.roulette();
    if (!r.ok) { setSpinning(false); return notify(r.error || "룰렛을 돌리지 못했어요"); }
    // 포인터(위쪽)에 당첨 칸 중앙이 오도록 회전
    const target = 360 * 6 + (360 - (r.slot * seg + seg / 2));
    setDeg((d) => d - (d % 360) + target);
    setTimeout(() => {
      setSpinning(false); setResult(r.pts);
      emitReward(r, "오늘의 룰렛");
      track("play", { label: "roulette", value: r.pts });
      onDone && onDone(r);
    }, 4200);
  };

  return (
    <div style={{ ...card, textAlign: "center" }}>
      <div className="flex items-center gap-2" style={{ fontWeight: 650, fontSize: 16, justifyContent: "center" }}><Gift size={18} color={C.coral} /> 오늘의 룰렛</div>
      <div style={{ position: "relative", width: 210, height: 210, margin: "16px auto 0" }}>
        <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: -6, transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "11px solid transparent", borderRight: "11px solid transparent", borderTop: `18px solid ${C.ink}`, zIndex: 2 }} />
        <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: `conic-gradient(${grad})`, transform: `rotate(${deg}deg)`, transition: spinning ? "transform 4s cubic-bezier(.17,.67,.12,1)" : "none", boxShadow: "0 10px 30px rgba(16,22,43,.18)", position: "relative" }}>
          {ROULETTE.map((x, i) => (
            <span key={i} style={{ position: "absolute", left: "50%", top: "50%", transform: `rotate(${i * seg + seg / 2}deg) translateY(-78px) translateX(-50%)`, transformOrigin: "0 0", color: "#fff", fontWeight: 650, fontSize: 13, textShadow: "0 1px 2px rgba(0,0,0,.3)" }}>{x.pts}</span>
          ))}
        </div>
        <div style={{ position: "absolute", inset: 78, borderRadius: "50%", background: "#fff", display: "grid", placeItems: "center", fontWeight: 650, fontSize: 13, color: C.ink, boxShadow: "0 2px 8px rgba(0,0,0,.12)" }}>P</div>
      </div>
      <div style={{ minHeight: 24, marginTop: 12, fontWeight: 650, color: C.violet }}>
        {result !== null ? (result === 100 ? "🎉 잭팟! 100P" : `${result}P 당첨!`) : done ? `오늘은 ${me.today.roulettePts ?? ""}P 받았어요. 내일 또 만나요` : "하루 한 번, 1P부터 잭팟 100P까지"}
      </div>
      <button onClick={spin} disabled={spinning || done} className="pv-btn pv-primary" style={{ marginTop: 10, padding: "12px 24px", borderRadius: 7, opacity: spinning || done ? 0.55 : 1 }}>
        {spinning ? "돌아가는 중…" : done ? "내일 다시" : "룰렛 돌리기"}
      </button>
    </div>
  );
}

/* ---------- 취향 테스트 ---------- */
export function TastePage() {
  const { data, member } = useApp();
  const { query, navigate } = useRoute();
  const shared = TYPES[query.r] ? query.r : null;
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(shared);
  const step = answers.length;

  useSEO({
    title: result && TYPES[result] ? `나의 프라이빗 유형: ${TYPES[result].name}` : "프라이빗 취향 테스트 — 나에게 맞는 프라이빗 공간 찾기",
    description: result && TYPES[result] ? `${TYPES[result].line}. ${TYPES[result].desc}` : "질문 7개로 알아보는 나의 프라이빗 유형. 고요한 힐링러부터 파티 메이커, 미식 호스트까지 8가지 결과와 어울리는 공간을 추천합니다.",
    path: "/play/test",
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "놀이터", path: "/play" }, { name: "취향 테스트", path: "/play/test" }])],
  });

  const pick = (i) => {
    const next = [...answers, i];
    setAnswers(next);
    if (next.length === QUESTIONS.length) {
      const r = scoreTest(next);
      setResult(r);
      navigate({ path: "/play/test", query: { r } }, { replace: true, keepScroll: true });
      track("play", { label: "test:" + r });
      gameApi.act("quiz", null, { result: r });
    }
  };
  const restart = () => { setAnswers([]); setResult(null); navigate("/play/test", { replace: true }); };
  const share = async () => {
    const url = `${window.location.origin}/play/test?r=${result}`;
    const text = `나의 프라이빗 유형은 '${TYPES[result].name}' ${TYPES[result].emoji}`;
    try { if (navigator.share) await navigator.share({ title: "프빗 취향 테스트", text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); alert("링크를 복사했어요"); } } catch { /* 취소 */ }
    gameApi.act("share", "test");
    track("share", { label: "test" });
  };

  const T = result ? TYPES[result] : null;
  const picks = useMemo(() => {
    if (!T || !data) return [];
    const pool = data.spaces.filter((s) => T.kinds.includes(s.kind.c3));
    const sorted = [...pool].sort((a, b) => (b.v || 0) - (a.v || 0) || (member?.region && a.s === member.region ? -1 : 0));
    return sorted.slice(0, 6);
  }, [T, data, member]);

  return (
    <Container className="py-10" style={{ maxWidth: 860 }}>
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "놀이터", to: "/play" }, { name: "취향 테스트" }]} />
      {!T ? (
        <div style={{ ...card, marginTop: 14, padding: "28px 24px" }}>
          <div style={{ fontSize: 12.5, fontWeight: 650, color: C.violet }}>Q{step + 1} / {QUESTIONS.length}</div>
          <div style={{ height: 6, background: "#EEF0F6", borderRadius: 9, marginTop: 8 }}><div style={{ width: `${(step / QUESTIONS.length) * 100}%`, height: "100%", background: C.violet, borderRadius: 9, transition: "width .3s" }} /></div>
          <h1 style={{ fontSize: "clamp(22px,4vw,28px)", fontWeight: 650, color: C.ink, margin: "22px 0 18px", lineHeight: 1.35 }}>{QUESTIONS[step].q}</h1>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {QUESTIONS[step].a.map(([label], i) => (
              <button key={label} onClick={() => pick(i)} className="pv-card" style={{ textAlign: "left", padding: "18px 18px", borderRadius: 10, border: `1.5px solid ${C.line}`, background: "#fff", fontSize: 15.5, fontWeight: 595, color: C.ink, cursor: "pointer" }}>{label}</button>
            ))}
          </div>
          {step > 0 && <button onClick={() => setAnswers(answers.slice(0, -1))} className="pv-link" style={{ marginTop: 16, background: "none", border: "none", cursor: "pointer", fontSize: 13.5 }}>← 이전 질문</button>}
        </div>
      ) : (
        <>
          <div style={{ ...card, marginTop: 14, padding: "32px 24px", textAlign: "center", background: "#f8f8fa" }}>
            <div style={{ fontSize: 13, fontWeight: 650, color: C.violet }}>나의 프라이빗 유형은</div>
            <div className="flex justify-center my-4"><CategoryIcon name={data.kinds.find(x => T.kinds.includes(x.c3))?.c1} size={56} /></div>
            <h1 style={{ fontSize: "clamp(26px,5vw,36px)", fontWeight: 650, color: C.ink, margin: "6px 0 0" }}>{T.name}</h1>
            <div style={{ fontSize: 15.5, fontWeight: 595, color: C.coral, marginTop: 8 }}>{T.line}</div>
            <p style={{ fontSize: 14.5, color: C.sub, lineHeight: 1.75, maxWidth: 560, margin: "14px auto 0" }}>{T.desc}</p>
            <div className="flex flex-wrap justify-center gap-2" style={{ marginTop: 16 }}>
              {T.kinds.map((k) => <Link key={k} to={`/category/${kindSlug(k)}`} className="pv-chip"><CategoryIcon name={data.kinds.find(x => x.c3 === k)?.c1} size={22} /> {k}</Link>)}
            </div>
            <div className="flex flex-wrap justify-center gap-2" style={{ marginTop: 22 }}>
              <button onClick={share} className="pv-btn pv-primary" style={{ padding: "12px 20px", borderRadius: 7 }}><Share2 size={16} /> 결과 공유하기</button>
              <button onClick={restart} className="pv-btn pv-ghost" style={{ padding: "12px 18px", borderRadius: 7 }}><RotateCcw size={15} /> 다시 하기</button>
            </div>
            {!member && <div style={{ fontSize: 12.5, color: C.sub, marginTop: 14 }}>로그인하고 테스트를 마치면 {ACTIONS.quiz.pts}P와 '취향 발견' 뱃지를 받아요.</div>}
          </div>
          {picks.length > 0 && (
            <div style={{ marginTop: 26 }}>
              <h2 style={{ fontSize: 20, fontWeight: 650, color: C.ink }}>{T.name}에게 어울리는 공간</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" style={{ marginTop: 14 }}>
                {picks.map((s) => <SpaceCard key={s.id} space={s} />)}
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" style={{ marginTop: 26 }}>
            {Object.entries(TYPES).map(([k, v]) => (
              <Link key={k} to={`/play/test?r=${k}`} onClick={() => setResult(k)} style={{ ...card, padding: 12, textDecoration: "none", textAlign: "center", borderColor: k === result ? C.violet : C.line }}>
                <div className="flex justify-center my-2"><CategoryIcon name={data.kinds.find(x => v.kinds.includes(x.c3))?.c1} size={32} /></div>
                <div style={{ fontSize: 12.5, fontWeight: 595, color: C.ink, marginTop: 4 }}>{v.name}</div>
              </Link>
            ))}
          </div>
        </>
      )}
    </Container>
  );
}

/* ---------- 공간 월드컵 ---------- */
function shuffle(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export function WorldcupPage() {
  const { data } = useApp();
  const kinds = useMemo(() => (data?.kinds || []).filter((k) => (data.kindCount[k.c3] || 0) > 0), [data]);
  const [round, setRound] = useState(null);
  const [next, setNext] = useState([]);
  const [i, setI] = useState(0);
  const [winner, setWinner] = useState(null);

  useSEO({
    title: "프라이빗 공간 월드컵 — 지금 가장 가고 싶은 공간은?",
    description: "파티룸, 프라이빗 사우나, 룸식당, 글램핑, 시네마룸… 16개 프라이빗 공간 유형 중 둘씩 골라 결승까지. 지금 내가 가장 끌리는 공간을 찾아보세요.",
    path: "/play/worldcup",
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "놀이터", path: "/play" }, { name: "공간 월드컵", path: "/play/worldcup" }])],
  });

  const start = () => { setRound(shuffle(kinds).slice(0, 16)); setNext([]); setI(0); setWinner(null); };
  const choose = (k) => {
    const nx = [...next, k];
    if (i + 2 >= round.length) {
      if (nx.length === 1) {
        setWinner(k); setRound(null);
        track("play", { label: "wc:" + k.c3 });
        gameApi.act("worldcup", null);
        return;
      }
      setRound(nx); setNext([]); setI(0);
    } else { setNext(nx); setI(i + 2); }
  };
  const label = round ? (round.length === 2 ? "결승" : `${round.length}강`) : "";

  return (
    <Container className="py-10" style={{ maxWidth: 960 }}>
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "놀이터", to: "/play" }, { name: "공간 월드컵" }]} />
      {!round && !winner && (
        <div style={{ ...card, marginTop: 14, padding: "34px 24px", textAlign: "center" }}>
          <Trophy className="mx-auto mb-4" color={C.violet} strokeWidth={1.4} size={47} />
          <h1 style={{ fontSize: "clamp(26px,5vw,36px)", fontWeight: 650, color: C.ink, margin: "8px 0 0" }}>프라이빗 공간 월드컵</h1>
          <p style={{ color: C.sub, fontSize: 15, marginTop: 10, lineHeight: 1.7 }}>프빗에 있는 공간 유형 16개가 무작위로 나옵니다.<br />둘 중 지금 더 가고 싶은 곳을 고르세요.</p>
          <button onClick={start} className="pv-btn pv-primary" style={{ marginTop: 20, padding: "14px 30px", borderRadius: 10, fontSize: 16 }}><Swords size={18} /> 16강 시작</button>
        </div>
      )}
      {round && (
        <div style={{ marginTop: 14 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
            <h1 style={{ fontSize: 22, fontWeight: 650, color: C.ink, margin: 0 }}>{label} <span style={{ color: C.sub, fontSize: 15 }}>{i / 2 + 1} / {round.length / 2}</span></h1>
            <button onClick={start} className="pv-link" style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13 }}>처음부터</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" style={{ position: "relative" }}>
            {[round[i], round[i + 1]].map((k) => (
              <button key={k.c3} onClick={() => choose(k)} className="pv-card pv-up" style={{ ...card, cursor: "pointer", textAlign: "center", padding: "34px 20px", minHeight: 260 }}>
                <div className="flex justify-center"><CategoryIcon name={k.c1} size={60} /></div>
                <div style={{ fontSize: 22, fontWeight: 650, color: C.ink, marginTop: 12 }}>{k.c3}</div>
                <div style={{ fontSize: 13.5, color: C.sub, marginTop: 6 }}>{k.form}</div>
                <div style={{ fontSize: 13, color: C.violet, fontWeight: 595, marginTop: 10 }}>{k.price}</div>
                <div className="flex flex-wrap justify-center gap-1" style={{ marginTop: 12 }}>
                  {(k.tags || []).slice(0, 4).map((t) => <span key={t} className="pv-chip" style={{ fontSize: 11.5 }}>#{t}</span>)}
                </div>
              </button>
            ))}
            <div aria-hidden="true" className="hidden sm:grid" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: 52, height: 52, borderRadius: "50%", background: C.ink, color: "#fff", placeItems: "center", fontWeight: 650 }}>VS</div>
          </div>
        </div>
      )}
      {winner && (
        <div style={{ ...card, marginTop: 14, padding: "34px 24px", textAlign: "center", background: "#f8f8fa" }}>
          <Crown size={30} color={C.gold} style={{ margin: "0 auto" }} />
          <div style={{ fontSize: 13, fontWeight: 650, color: "#B57E00", marginTop: 6 }}>나의 우승 공간</div>
          <div className="flex justify-center my-4"><CategoryIcon name={winner.c1} size={60} /></div>
          <h1 style={{ fontSize: "clamp(26px,5vw,34px)", fontWeight: 650, color: C.ink, margin: "6px 0 0" }}>{winner.c3}</h1>
          <p style={{ color: C.sub, fontSize: 14.5, marginTop: 8 }}>{winner.form} · {winner.price}</p>
          <div className="flex flex-wrap justify-center gap-2" style={{ marginTop: 20 }}>
            <Link to={`/category/${kindSlug(winner.c3)}`} className="pv-btn pv-primary" style={{ padding: "12px 20px", borderRadius: 7 }}>{winner.c3} {data.kindCount[winner.c3] || 0}곳 보기</Link>
            <button onClick={start} className="pv-btn pv-ghost" style={{ padding: "12px 18px", borderRadius: 7 }}><RotateCcw size={15} /> 한 번 더</button>
          </div>
        </div>
      )}
    </Container>
  );
}

export { LEVELS };
