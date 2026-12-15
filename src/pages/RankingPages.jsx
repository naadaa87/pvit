import React, { useEffect, useState } from "react";
import { Trophy, Crown, Medal, Flame, MessageSquare, Star, Heart, Eye } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { useSEO, ld } from "../lib/seo.jsx";
import { gameApi, ago } from "../lib/game.js";
import { LEVELS, BADGES, BOARD_MAP, TITLE_MIN_LEVEL, fmtP, levelOf } from "../content/game.js";
import { Container, Breadcrumb, Empty } from "../components/ui.jsx";
import { LevelChip, Nick, BadgeTile, LevelBar, lvInfo, Stars } from "../components/game-ui.jsx";

const card = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 20, padding: 20 };
const PERIODS = [["week", "주간"], ["month", "월간"], ["all", "전체"]];
const BYS = [["points", "포인트", "P"], ["posts", "글", "개"], ["reviews", "후기", "개"], ["likes", "공감", "개"]];

export function RankingPage() {
  const { member } = useApp();
  const [period, setPeriod] = useState("week");
  const [by, setBy] = useState("points");
  const [res, setRes] = useState(null);
  const [hall, setHall] = useState([]);
  useEffect(() => { setRes(null); gameApi.ranking(period, by).then(setRes); }, [period, by]);
  useEffect(() => { gameApi.hall().then((r) => r.ok && setHall(r.list)); }, []);

  useSEO({
    title: "프빗 랭킹 — 주간·월간 활동 순위와 명예의 전당",
    description: "프빗 회원들의 주간·월간·전체 포인트 랭킹, 글·후기·공감 순위, Lv.6 이상 명예의 전당을 확인하세요.",
    path: "/ranking",
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "랭킹", path: "/ranking" }])],
  });

  const unit = BYS.find((b) => b[0] === by)[2];
  const list = res?.list || [];
  const podium = list.slice(0, 3);

  return (
    <div>
      <section style={{ background: "radial-gradient(700px 300px at 50% -30%, rgba(244,183,64,.22), transparent 70%), #fff", borderBottom: `1px solid ${C.line}` }}>
        <Container className="py-10 sm:py-12">
          <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "랭킹" }]} />
          <h1 style={{ fontSize: "clamp(28px,5vw,40px)", fontWeight: 900, color: C.ink, margin: "8px 0 0" }}><Trophy size={30} color={C.gold} style={{ display: "inline", marginTop: -6 }} /> 프빗 랭킹</h1>
          <p style={{ color: C.sub, fontSize: 15, marginTop: 8 }}>출석·글·후기·공감으로 쌓은 포인트 순위예요. 주간 랭킹은 최근 7일 기준입니다.</p>
          <div className="flex flex-wrap gap-2" style={{ marginTop: 18 }}>
            {PERIODS.map(([k, l]) => <button key={k} className="pv-tab" aria-pressed={period === k} onClick={() => setPeriod(k)}>{l}</button>)}
            <span style={{ width: 10 }} />
            {BYS.map(([k, l]) => <button key={k} className="pv-tab" aria-pressed={by === k} onClick={() => setBy(k)}>{l}</button>)}
          </div>
        </Container>
      </section>

      <Container className="py-8">
        {res && !res.ok ? (
          <Empty icon={Trophy} title="랭킹을 불러오지 못했어요" desc={res.error || "잠시 후 다시 시도해 주세요."} />
        ) : !res ? (
          <div className="pv-skel" style={{ height: 300 }} />
        ) : list.length === 0 ? (
          <Empty icon={Trophy} title="아직 순위가 없어요" desc="첫 번째 주인공이 되어 보세요. 출석 체크만 해도 순위에 올라요." action="놀이터 가기" to="/play" />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3 items-end" style={{ maxWidth: 640, margin: "0 auto" }}>
              {[1, 0, 2].map((idx) => podium[idx] && (
                <div key={idx} style={{ ...card, textAlign: "center", padding: "18px 10px", minHeight: idx === 0 ? 200 : 170, background: idx === 0 ? "linear-gradient(180deg,#FFF6DD,#fff)" : "#fff" }}>
                  <div style={{ fontSize: idx === 0 ? 40 : 32 }}>{["🥇", "🥈", "🥉"][idx]}</div>
                  <div style={{ marginTop: 6 }}><Nick uid={podium[idx].uid} nickname={podium[idx].nickname} level={podium[idx].level} title={podium[idx].title} /></div>
                  <div style={{ fontWeight: 900, fontSize: 20, color: C.violet, marginTop: 8 }}>{podium[idx].score.toLocaleString()}{unit}</div>
                </div>
              ))}
            </div>
            <div style={{ ...card, marginTop: 18, padding: 0, overflow: "hidden" }}>
              {list.map((r) => (
                <div key={r.uid} className="flex items-center gap-3" style={{ padding: "12px 18px", borderBottom: `1px solid ${C.line}`, background: member && r.uid === member.id ? C.violetSoft : "#fff" }}>
                  <span style={{ width: 30, fontWeight: 900, color: r.rank <= 3 ? C.gold : C.sub, textAlign: "center" }}>{r.rank}</span>
                  <Nick uid={r.uid} nickname={r.nickname} level={r.level} title={r.title} />
                  <span className="hidden sm:inline"><LevelChip level={r.level} small /></span>
                  <span style={{ marginLeft: "auto", fontWeight: 900, color: C.ink }}>{r.score.toLocaleString()}{unit}</span>
                </div>
              ))}
            </div>
            {member && !res.mine && <div style={{ fontSize: 13.5, color: C.sub, marginTop: 12, textAlign: "center" }}>{member.nickname}님은 아직 50위 밖이에요. <Link to="/play" className="pv-link">놀이터</Link>에서 포인트를 모아 보세요.</div>}
          </>
        )}

        <div style={{ ...card, marginTop: 24 }}>
          <div className="flex items-center gap-2" style={{ fontWeight: 900, fontSize: 17 }}><Crown size={19} color={C.gold} /> 명예의 전당 <span style={{ fontSize: 12.5, color: C.sub, fontWeight: 700 }}>Lv.6 프라이빗 마스터 이상</span></div>
          {hall.length ? (
            <div className="flex flex-wrap gap-3" style={{ marginTop: 14 }}>
              {hall.map((h) => (
                <div key={h.uid} style={{ border: `2px solid ${lvInfo(h.level).color}`, borderRadius: 14, padding: "10px 14px" }}>
                  <Nick uid={h.uid} nickname={h.nickname} level={h.level} title={h.title} />
                  <div style={{ fontSize: 12, color: C.sub, marginTop: 3 }}>{fmtP(h.points)}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 13.5, color: C.sub, marginTop: 10 }}>아직 비어 있어요. 20,000P를 모으면 이곳에 이름이 올라갑니다.</div>
          )}
        </div>
      </Container>
    </div>
  );
}

/* ---------- 등급·뱃지 ---------- */
export function BadgesPage() {
  const { member, notify } = useApp();
  const [me, setMe] = useState(null);
  useEffect(() => { if (member) gameApi.me().then((r) => r.ok && !r.guest && setMe(r)); }, [member]);

  useSEO({
    title: "프빗 회원 등급과 뱃지 — 활동할수록 올라가는 7단계 등급",
    description: `방문객부터 프빗 레전드까지 7단계 회원 등급과 ${BADGES.length}개 뱃지를 소개합니다. 출석·글쓰기·후기·공간 탐험으로 포인트를 모아 등급을 올려 보세요.`,
    path: "/badges",
    jsonLd: [
      ld.breadcrumb([{ name: "홈", path: "/" }, { name: "등급·뱃지", path: "/badges" }]),
      ld.faq([
        ["프빗 회원 등급은 어떻게 올라가나요?", "출석 체크, 글·댓글·후기 작성, 공간 둘러보기 같은 활동으로 포인트(P)가 쌓이고, 누적 포인트에 따라 7단계 등급이 정해집니다."],
        ["포인트는 현금처럼 쓸 수 있나요?", "현재 포인트는 등급·랭킹·뱃지를 위한 활동 점수이며 현금이나 쿠폰으로 바꿀 수 없습니다."],
        ["도배로 포인트를 모을 수 있나요?", "활동마다 하루 상한이 있고, 같은 공간·가이드는 한 번만 인정됩니다. 부정 활동은 운영자가 포인트를 회수하거나 활동을 제한할 수 있습니다."],
      ]),
    ],
  });

  const owned = new Set(me?.profile?.badges || []);
  const level = me?.profile?.level || 1;
  const title = me?.profile?.title || null;
  const setTitle = async (id) => {
    if (!me) return;
    if (!owned.has(id)) return notify("아직 얻지 못한 뱃지예요");
    if (level < TITLE_MIN_LEVEL) return notify(`대표 뱃지는 Lv.${TITLE_MIN_LEVEL}부터 달 수 있어요`);
    const r = await gameApi.title(title === id ? null : id);
    if (!r.ok) return notify(r.error);
    setMe({ ...me, profile: { ...me.profile, title: r.title } });
    notify(r.title ? "대표 뱃지를 바꿨어요" : "대표 뱃지를 뗐어요");
  };
  const groups = [...new Set(BADGES.map((b) => b.group))];

  return (
    <Container className="py-10">
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "등급·뱃지" }]} />
      <h1 style={{ fontSize: "clamp(26px,5vw,38px)", fontWeight: 900, color: C.ink, margin: "6px 0 0" }}>회원 등급과 뱃지</h1>
      <p style={{ color: C.sub, fontSize: 15, marginTop: 8, lineHeight: 1.65, maxWidth: 680 }}>
        프빗에서 활동하면 포인트(P)가 쌓이고, 누적 포인트로 등급이 올라갑니다. 포인트는 활동 점수라 현금이나 쿠폰으로 바꿀 수는 없어요.
      </p>

      {me && (
        <div style={{ ...card, marginTop: 18 }}>
          <div className="flex items-center gap-3 flex-wrap">
            <div style={{ fontWeight: 900, fontSize: 18 }}>{member.nickname}</div>
            <LevelChip level={level} />
            <span style={{ fontWeight: 900, color: C.violet }}>{fmtP(me.profile.points)}</span>
            <span style={{ fontSize: 13, color: C.sub }}>뱃지 {owned.size}/{BADGES.length}</span>
          </div>
          <div style={{ marginTop: 12 }}><LevelBar points={me.profile.points} /></div>
          <div style={{ fontSize: 12.5, color: C.sub, marginTop: 10 }}>얻은 뱃지를 누르면 대표 뱃지(칭호)로 닉네임 앞에 붙어요 · Lv.{TITLE_MIN_LEVEL}부터</div>
        </div>
      )}

      <h2 style={{ fontSize: 20, fontWeight: 900, color: C.ink, marginTop: 30 }}>7단계 등급</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" style={{ marginTop: 12 }}>
        {LEVELS.map((l) => (
          <div key={l.lv} style={{ ...card, padding: 16, borderTop: `4px solid ${l.color}`, opacity: me && level < l.lv ? 0.75 : 1 }}>
            <div className="flex items-center justify-between">
              <span style={{ fontWeight: 900, color: l.color }}>Lv.{l.lv}</span>
              {me && level === l.lv && <span style={{ fontSize: 11.5, fontWeight: 900, color: "#fff", background: l.color, borderRadius: 99, padding: "2px 8px" }}>현재</span>}
            </div>
            <div style={{ fontWeight: 900, fontSize: 17, color: C.ink, marginTop: 4 }}>{l.name}</div>
            <div style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>{l.min.toLocaleString()}P 이상</div>
            <div style={{ fontSize: 13, color: C.text, marginTop: 8, lineHeight: 1.5 }}>{l.perk}</div>
          </div>
        ))}
      </div>

      <h2 style={{ fontSize: 20, fontWeight: 900, color: C.ink, marginTop: 34 }}>뱃지 {BADGES.length}종</h2>
      {groups.map((g) => (
        <div key={g} style={{ marginTop: 16 }}>
          <div style={{ fontSize: 13.5, fontWeight: 900, color: C.sub, marginBottom: 8 }}>{g}</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {BADGES.filter((b) => b.group === g).map((b) => (
              <BadgeTile key={b.id} badge={b} owned={!me || owned.has(b.id)} active={title === b.id} onClick={me ? () => setTitle(b.id) : undefined} />
            ))}
          </div>
        </div>
      ))}
    </Container>
  );
}

/* ---------- 회원 공개 프로필 ---------- */
export function UserPage({ id }) {
  const { data } = useApp();
  const [res, setRes] = useState(null);
  useEffect(() => { gameApi.user(id).then(setRes); }, [id]);
  const p = res?.profile;
  useSEO({ title: p ? `${p.nickname}님의 프로필` : "회원 프로필", description: "프빗 회원 프로필", path: `/u/${id}`, noindex: true });

  if (!res) return <Container className="py-12"><div className="pv-skel" style={{ height: 240 }} /></Container>;
  if (!res.ok) return <Container className="py-12"><Empty icon={Trophy} title="프로필을 찾을 수 없어요" desc={res.error} action="랭킹 보기" to="/ranking" /></Container>;
  const l = lvInfo(p.level);
  const st = p.stats;
  return (
    <Container className="py-10" style={{ maxWidth: 900 }}>
      <div style={{ ...card, padding: 24, border: p.level >= 4 ? `2px solid ${l.color}` : card.border }}>
        <div className="flex items-center gap-4 flex-wrap">
          <div style={{ width: 64, height: 64, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 26, fontWeight: 900, color: "#fff", background: `linear-gradient(135deg, ${l.color}, ${C.violet2})` }}>{p.nickname.slice(0, 1)}</div>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 900, color: C.ink, margin: 0 }}><Nick nickname={p.nickname} level={p.level} title={p.title} size={22} /></h1>
            <div style={{ fontSize: 13.5, color: C.sub, marginTop: 4 }}>{p.bio || "한 줄 소개가 아직 없어요"}</div>
          </div>
          <div style={{ marginLeft: "auto", textAlign: "right" }}>
            <LevelChip level={p.level} />
            <div style={{ fontWeight: 900, fontSize: 20, color: C.violet, marginTop: 4 }}>{fmtP(p.points)}</div>
          </div>
        </div>
        <div style={{ marginTop: 16 }}><LevelBar points={p.points} /></div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2" style={{ marginTop: 16 }}>
          {[[Flame, "최고 연속 출석", st.best_streak + "일"], [MessageSquare, "글", st.posts], [MessageSquare, "댓글", st.comments], [Star, "후기", st.reviews], [Heart, "받은 공감", st.likes_got], [Eye, "둘러본 공간", st.views]].map(([I, k, v]) => (
            <div key={k} style={{ background: "#F7F8FB", borderRadius: 12, padding: "10px 8px", textAlign: "center" }}>
              <I size={15} color={C.sub} style={{ margin: "0 auto" }} />
              <div style={{ fontWeight: 900, fontSize: 16, marginTop: 4 }}>{v}</div>
              <div style={{ fontSize: 11.5, color: C.sub }}>{k}</div>
            </div>
          ))}
        </div>
      </div>
      <h2 style={{ fontSize: 18, fontWeight: 900, marginTop: 26 }}>뱃지 {p.badges.length}개</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3" style={{ marginTop: 10 }}>
        {BADGES.filter((b) => p.badges.includes(b.id)).map((b) => <BadgeTile key={b.id} badge={b} owned />)}
      </div>
      {res.posts.length > 0 && (
        <>
          <h2 style={{ fontSize: 18, fontWeight: 900, marginTop: 26 }}>최근 글</h2>
          <div style={{ ...card, padding: 0, marginTop: 10 }}>
            {res.posts.map((x) => (
              <Link key={x.id} to={`/community/post/${x.id}`} className="flex items-center gap-3" style={{ padding: "12px 16px", borderBottom: `1px solid ${C.line}`, textDecoration: "none", color: C.text }}>
                <span className="pv-chip" style={{ padding: "3px 8px", fontSize: 11.5 }}>{BOARD_MAP[x.board]?.name || x.board}</span>
                <span style={{ fontWeight: 700 }}>{x.title}</span>
                <span style={{ marginLeft: "auto", fontSize: 12, color: C.sub }}>{ago(x.created)}</span>
              </Link>
            ))}
          </div>
        </>
      )}
      {res.reviews.length > 0 && (
        <>
          <h2 style={{ fontSize: 18, fontWeight: 900, marginTop: 26 }}>최근 후기</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" style={{ marginTop: 10 }}>
            {res.reviews.map((r) => (
              <Link key={r.id} to={`/space/${r.space_id}`} style={{ ...card, padding: 14, textDecoration: "none", color: C.text }}>
                <div style={{ fontWeight: 800 }}>{data?.byId[r.space_id]?.n || r.space_id}</div>
                <Stars value={r.rating} size={13} />
                <div style={{ fontSize: 13, color: C.sub, marginTop: 4, lineHeight: 1.5 }}>{r.body.slice(0, 80)}</div>
              </Link>
            ))}
          </div>
        </>
      )}
    </Container>
  );
}

export { levelOf, Medal };
