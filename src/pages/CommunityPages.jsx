import React, { useEffect, useState } from "react";
import { Eye, MessageCircle, ThumbsUp, Flame, Send, ChevronRight, PenSquare, Search, Siren, Trash2, Pencil, Pin, LogIn } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { useSEO, ld, SITE } from "../lib/seo.jsx";
import { communityApi, ago } from "../lib/game.js";
import { track } from "../lib/track.js";
import { BOARDS, BOARD_MAP } from "../content/game.js";
import { Container, SectionHead, Breadcrumb, Empty } from "../components/ui.jsx";
import { Nick } from "../components/game-ui.jsx";
import { NotFoundPage } from "./StaticPages.jsx";

/* ------------------------------------------------------------
   운영팀 팁 — 회원 글과 구분되는 고정 글 (주소 /community/1~8 유지)
   ------------------------------------------------------------ */
export const TIPS = [
  { id: 1, tab: "예약 팁", title: "프라이빗 사우나 예약 전에 꼭 물어볼 네 가지", body: "프라이빗 사우나는 사진만 보고 고르면 실패하기 쉽습니다. 예약 전에 네 가지만 확인하세요.\n\n1) 독립룸인지, 건물 전체를 한 팀이 쓰는 단독 대관인지\n2) 샤워실과 화장실이 룸 안에 있는지 (복도 공용이면 프라이빗 체감이 크게 떨어집니다)\n3) 탕 물을 팀마다 새로 받는지, 순환식인지\n4) 수건·가운·어메니티 제공 여부와 커플 이용 가능 여부\n\n전화 한 통으로 \"샤워실이 룸 안에 있나요?\"만 물어도 실패 확률이 확 줄어듭니다." },
  { id: 2, tab: "모임 준비", title: "20명 생일파티, 파티룸 정원은 몇 명짜리를 잡아야 할까", body: "20명이 모인다면 정원 25명 이상인 곳을 권합니다. 테이블과 케이크, 풍선을 세팅하면 체감 공간이 생각보다 많이 줄어요.\n\n예약 전에 확인할 것: 노래방 기기 유무, 주류 반입 규정, 주차 대수, 퇴실 시 청소 범위, 추가 인원 요금. 장식 테이프 사용이 금지된 곳도 많으니 미리 물어보세요." },
  { id: 3, tab: "키즈", title: "프라이빗 워터룸, 아이와 가기 전에 체크할 것", body: "가장 중요한 건 수온입니다. 예약할 때 몇 도로 맞춰 주는지 물어보세요. 34도 안팎이면 아이들이 오래 놀아도 덜 춥습니다.\n\n수건은 아이 한 명당 두 장, 갈아입을 옷과 방수 기저귀를 챙기세요. 보호자 입수 가능 여부와 간식 반입 규정도 곳마다 다릅니다." },
  { id: 4, tab: "데이트", title: "기념일 코스: 프라이빗 키친에서 요리하고 시네마룸으로", body: "저녁에 프라이빗 키친에서 둘이 요리하고, 이어서 시네마룸에서 영화 한 편. 두 곳이 걸어서 10분 안이면 동선이 편합니다.\n\n키친은 기본 양념과 식기 제공 범위를, 시네마룸은 OTT 계정 제공 여부와 음식 반입 가능 여부를 확인하세요." },
  { id: 5, tab: "스파", title: "1인 세신샵 처음 가는 분을 위한 안내", body: "1인 세신샵은 관리사 한 명이 한 사람만 맡는 독립 관리실 구조입니다. 코스는 대체로 6만~18만 원대이고, 처음이라면 기본 코스로 충분합니다.\n\n관리사 성별 지정, 여성 전용 시간대, 예약 변경 규정을 먼저 확인하세요. 피부가 예민하면 강도를 미리 말해 두는 게 좋습니다." },
  { id: 6, tab: "호스트", title: "[호스트] 문의가 늘어나는 공간 소개의 공통점", body: "프빗에 들어오는 공간 정보를 정리하다 보면, 문의가 많은 곳의 소개 글에는 공통점이 있습니다.\n\n• 대표 사진이 낮·밤 두 버전으로 있다\n• 인원별 세팅 예시가 있다 (4인·10인·20인)\n• '프라이빗' 기준을 구체적으로 쓴다 (화장실 전용 여부, 다른 팀과 동선 분리)\n• 가격에 무엇이 포함되는지 한 줄로 정리돼 있다\n\n호스트 입점 신청을 하시면 이 기준에 맞춰 정보를 정리해 드립니다." },
  { id: 7, tab: "주의", title: "'독립룸'이라는데 화장실은 공용? 예약 전 확인법", body: "업체마다 '프라이빗'의 기준이 다릅니다. 룸은 닫혀 있어도 복도와 화장실을 다른 팀과 같이 쓰는 구조가 흔해요.\n\n\"화장실이 룸 전용인가요?\", \"같은 시간에 다른 팀도 이용하나요?\" 두 가지만 물어보면 대부분 걸러집니다. 프빗은 이 차이를 S(독채·단독), A(독립룸), B(구획형) 등급으로 표시하고 있습니다." },
  { id: 8, tab: "여행", title: "제주 독채 숙소, 가족여행과 커플여행은 고르는 기준이 다르다", body: "가족여행이라면 마당이 있는 단층 독채가 편합니다. 아이가 뛰어도 아래층 걱정이 없어요. 커플여행이라면 오션뷰 복층이나 개별 자쿠지가 있는 곳의 만족도가 높습니다.\n\n겨울에는 난방비를 따로 받는 곳이 있으니 총액으로 비교하세요." },
];
export const POSTS = TIPS; // 관리자 화면 라벨 호환

const card = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16 };

function BoardTag({ board }) {
  return <span style={{ color: C.violet, background: C.violetSoft, padding: "3px 9px", borderRadius: 999, fontSize: 11.5, fontWeight: 800 }}>{BOARD_MAP[board]?.name || board}</span>;
}

function PostRow({ p }) {
  return (
    <Link to={`/community/post/${p.id}`} className="pv-card" style={{ ...card, display: "block", textDecoration: "none", padding: "15px 18px" }}>
      <div className="flex items-center gap-2"><BoardTag board={p.board} /><span style={{ fontSize: 12, color: C.sub }}>{ago(p.created)}</span></div>
      <div className="pv-clamp2" style={{ fontWeight: 800, fontSize: 15.5, color: C.ink, marginTop: 8, lineHeight: 1.45 }}>{p.title}</div>
      {p.excerpt && <div className="pv-clamp2" style={{ fontSize: 13.5, color: C.sub, marginTop: 4, lineHeight: 1.55 }}>{p.excerpt}</div>}
      <div className="flex items-center gap-3" style={{ fontSize: 12, color: C.sub, marginTop: 10 }}>
        <Nick nickname={p.nickname} level={p.level} title={p.title_b} size={12.5} />
        <span className="flex items-center gap-1"><Eye size={11} /> {p.views}</span>
        <span className="flex items-center gap-1"><MessageCircle size={11} /> {p.comments}</span>
        <span className="flex items-center gap-1"><ThumbsUp size={11} /> {p.likes}</span>
      </div>
    </Link>
  );
}

/* ---------- 목록 ---------- */
export function CommunityPage() {
  const { query, navigate } = useRoute();
  const board = BOARD_MAP[query.board] ? query.board : "";
  const sort = query.sort === "hot" ? "hot" : "new";
  const page = Math.max(1, Number(query.page) || 1);
  const [kw, setKw] = useState(query.q || "");
  const [res, setRes] = useState(null);

  useEffect(() => {
    setRes(null);
    communityApi.list({ board, sort, page, q: query.q }).then(setRes);
  }, [board, sort, page, query.q]);

  useSEO({
    title: "프라이빗 공간 커뮤니티 — 질문·추천, 다녀온 후기, 모임 장소 고민",
    description: "파티룸·룸식당·프라이빗 사우나·글램핑을 다녀온 회원들의 후기와 질문, 상견례·돌잔치·워크숍 장소 고민을 나누는 프빗 커뮤니티입니다.",
    path: "/community",
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "커뮤니티", path: "/community" }]),
      ld.itemList("프빗 운영팀 팁", TIPS.map((t) => ({ name: t.title, path: `/community/${t.id}` })))],
  });

  const go = (q) => navigate({ path: "/community", query: { board, sort, ...q } });
  const offline = res && !res.ok;
  const list = res?.ok ? res.list : [];
  const pages = res?.ok ? Math.max(1, Math.ceil(res.total / res.pageSize)) : 1;

  return (
    <Container className="py-8">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <SectionHead eyebrow="COMMUNITY" title="프라이빗 공간 커뮤니티" sub="다녀온 이야기, 고민 상담, 꿀팁을 나눠요. 글을 쓰면 20P, 댓글은 5P가 쌓여요." as="h1" />
        <Link to={`/community/write${board ? "?board=" + board : ""}`} className="pv-btn pv-primary" style={{ padding: "11px 18px", borderRadius: 12, marginBottom: 22 }}><PenSquare size={16} /> 글쓰기</Link>
      </div>
      <div className="flex gap-1.5" style={{ overflowX: "auto", paddingBottom: 8, marginBottom: 12 }}>
        <button className={`pv-chip ${!board ? "on" : ""}`} onClick={() => go({ board: "", page: 1 })} style={{ flexShrink: 0 }}>전체</button>
        {BOARDS.map((b) => <button key={b.id} title={b.desc} className={`pv-chip ${board === b.id ? "on" : ""}`} onClick={() => go({ board: b.id, page: 1 })} style={{ flexShrink: 0 }}>{b.name}</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-2" style={{ marginBottom: 16 }}>
        <button className="pv-tab" aria-pressed={sort === "new"} onClick={() => go({ sort: "new", page: 1 })}>최신순</button>
        <button className="pv-tab" aria-pressed={sort === "hot"} onClick={() => go({ sort: "hot", page: 1 })}><Flame size={13} style={{ display: "inline", marginTop: -2 }} /> 인기순</button>
        <form onSubmit={(e) => { e.preventDefault(); go({ q: kw.trim(), page: 1 }); }} className="flex" style={{ marginLeft: "auto", gap: 6 }}>
          <input className="pv-input" style={{ width: 200, padding: "8px 12px" }} placeholder="제목·내용 검색" value={kw} onChange={(e) => setKw(e.target.value)} aria-label="커뮤니티 검색" />
          <button className="pv-btn pv-ghost" style={{ padding: "8px 12px", borderRadius: 10 }} aria-label="검색"><Search size={15} /></button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {!res && [...Array(4)].map((_, i) => <div key={i} className="pv-skel" style={{ height: 96 }} />)}
          {offline && (
            <div style={{ ...card, padding: "22px 20px", color: C.sub, fontSize: 14, lineHeight: 1.6 }}>
              회원 게시판을 여는 중이에요. 잠시 뒤 다시 들러 주세요. 그동안 오른쪽의 운영팀 팁을 먼저 읽어 보셔도 좋아요.
            </div>
          )}
          {res?.ok && list.length === 0 && (
            <Empty icon={PenSquare} title={query.q ? "검색 결과가 없어요" : "첫 글의 주인공이 되어 주세요"} desc={query.q ? "다른 단어로 찾아보세요." : "다녀온 공간 이야기나 장소 고민을 올려 주세요. 첫 글 뱃지와 20P를 드려요."} action="글쓰기" to="/community/write" />
          )}
          {list.map((p) => <PostRow key={p.id} p={p} />)}
          {res?.ok && pages > 1 && (
            <div className="flex justify-center gap-1.5" style={{ marginTop: 8 }}>
              {Array.from({ length: Math.min(pages, 10) }, (_, i) => i + 1).map((n) => (
                <button key={n} className="pv-tab" aria-pressed={n === page} onClick={() => go({ page: n, q: query.q })}>{n}</button>
              ))}
            </div>
          )}
        </div>
        <aside>
          <div style={{ ...card, borderRadius: 18, padding: 18, position: "sticky", top: 80 }}>
            <div className="flex items-center gap-1.5" style={{ fontWeight: 900, fontSize: 15, color: C.ink, marginBottom: 6 }}><Pin size={15} color={C.violet} /> 프빗 운영팀 팁</div>
            <div style={{ fontSize: 12, color: C.sub, marginBottom: 8 }}>공간을 고를 때 자주 받는 질문을 정리했어요</div>
            {TIPS.map((p) => (
              <Link key={p.id} to={`/community/${p.id}`} className="w-full flex gap-2.5" style={{ textDecoration: "none", padding: "9px 0", borderBottom: `1px solid ${C.line}` }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: C.violet, width: 46, flexShrink: 0, paddingTop: 2 }}>{p.tab}</span>
                <span className="pv-clamp2" style={{ fontSize: 13.5, fontWeight: 700, color: C.ink, lineHeight: 1.45 }}>{p.title}</span>
              </Link>
            ))}
            <Link to="/play" className="pv-btn pv-ghost w-full" style={{ marginTop: 14, padding: 11, borderRadius: 12, fontSize: 13.5 }}>🎮 놀이터에서 포인트 모으기</Link>
          </div>
        </aside>
      </div>
    </Container>
  );
}

/* ---------- 운영팀 팁 (정적) ---------- */
export function PostPage({ id }) {
  const p = TIPS.find((x) => String(x.id) === String(id));
  if (!p) return <NotFoundPage />;
  const related = TIPS.filter((x) => x.id !== p.id).slice(0, 4);
  useSEO({
    title: p.title,
    description: p.body.replace(/\s+/g, " ").slice(0, 150),
    path: `/community/${p.id}`,
    type: "article",
    jsonLd: [
      ld.breadcrumb([{ name: "홈", path: "/" }, { name: "커뮤니티", path: "/community" }, { name: p.title, path: `/community/${p.id}` }]),
      ld.article({ title: p.title, description: p.body.slice(0, 150), path: `/community/${p.id}`, date: "2026-12-15", section: p.tab }),
    ],
  });
  return (
    <Container className="py-8">
      <article style={{ maxWidth: 760, margin: "0 auto" }}>
        <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "커뮤니티", to: "/community" }, { name: "운영팀 팁" }]} />
        <div className="flex items-center gap-2" style={{ fontSize: 12, fontWeight: 800 }}>
          <span style={{ color: C.violet, background: C.violetSoft, padding: "4px 10px", borderRadius: 999 }}>운영팀 팁 · {p.tab}</span>
        </div>
        <h1 style={{ fontSize: "clamp(21px, 3.6vw, 28px)", fontWeight: 900, color: C.ink, lineHeight: 1.35, margin: "12px 0 8px" }}>{p.title}</h1>
        <div style={{ fontSize: 13, color: C.sub, paddingBottom: 16, borderBottom: `1px solid ${C.line}` }}>프빗 운영팀</div>
        <div style={{ fontSize: 15.5, color: C.text, lineHeight: 1.85, padding: "22px 0", whiteSpace: "pre-line" }}>{p.body}</div>
        <div style={{ ...card, padding: 18, background: "#F7F5FF", borderColor: "#E3DEFF" }}>
          <div style={{ fontWeight: 900, color: C.ink }}>직접 다녀온 이야기가 있나요?</div>
          <div style={{ fontSize: 13.5, color: C.sub, marginTop: 4 }}>커뮤니티에 후기나 질문을 남기면 다른 분들께 큰 도움이 돼요.</div>
          <Link to="/community/write" className="pv-btn pv-primary" style={{ marginTop: 12, padding: "10px 16px", borderRadius: 11 }}><PenSquare size={15} /> 글쓰기</Link>
        </div>
        <div style={{ marginTop: 30 }}>
          <div style={{ fontWeight: 900, fontSize: 16.5, color: C.ink, marginBottom: 12 }}>다른 팁</div>
          {related.map((r) => (
            <Link key={r.id} to={`/community/${r.id}`} className="flex items-center gap-2" style={{ padding: "10px 0", borderBottom: `1px solid ${C.line}`, textDecoration: "none", color: C.text, fontWeight: 700, fontSize: 14 }}>
              <ChevronRight size={14} color={C.violet} /> {r.title}
            </Link>
          ))}
        </div>
      </article>
    </Container>
  );
}

/* ---------- 회원 글 ---------- */
export function UserPostPage({ id }) {
  const { member, notify, data } = useApp();
  const { navigate } = useRoute();
  const [res, setRes] = useState(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => communityApi.get(id).then(setRes);
  useEffect(() => { setRes(null); load(); }, [id]);

  const p = res?.ok ? res.post : null;
  useSEO({
    title: p ? p.title : "커뮤니티 글",
    description: p ? p.body.replace(/\s+/g, " ").slice(0, 150) : "프빗 커뮤니티",
    path: `/community/post/${id}`,
    type: "article",
    noindex: res && !res.ok,
    jsonLd: p ? [{
      "@context": "https://schema.org", "@type": "DiscussionForumPosting",
      headline: p.title, text: p.body.slice(0, 1000), datePublished: new Date(p.created).toISOString(),
      url: `${SITE.url}/community/post/${id}`, author: { "@type": "Person", name: p.nickname || "탈퇴한 회원" },
      interactionStatistic: [
        { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: p.likes },
        { "@type": "InteractionCounter", interactionType: "https://schema.org/CommentAction", userInteractionCount: p.comments },
      ],
    }] : [],
  });

  if (!res) return <Container className="py-10"><div className="pv-skel" style={{ height: 300, maxWidth: 760, margin: "0 auto" }} /></Container>;
  if (!res.ok) return <Container className="py-12"><Empty icon={MessageCircle} title="글을 찾을 수 없어요" desc={res.error} action="커뮤니티로" to="/community" /></Container>;

  const like = async () => {
    if (!member) return notify("로그인하고 공감해 주세요");
    const r = await communityApi.like(id);
    if (!r.ok) return notify(r.error);
    setRes({ ...res, liked: r.liked, post: { ...p, likes: r.likes } });
  };
  const add = async () => {
    if (!member) return notify("로그인하고 댓글을 남겨 주세요");
    if (input.trim().length < 2 || busy) return;
    setBusy(true);
    const r = await communityApi.comment(id, input.trim());
    setBusy(false);
    if (!r.ok) return notify(r.error);
    setInput(""); load();
  };
  const del = async () => {
    if (!confirmIt("이 글을 지울까요?")) return;
    const r = await communityApi.remove(id);
    if (r.ok) { notify("글을 지웠어요"); navigate("/community"); } else notify(r.error);
  };
  const delC = async (cid) => {
    if (!confirmIt("댓글을 지울까요?")) return;
    const r = await communityApi.removeComment(cid);
    if (r.ok) load(); else notify(r.error);
  };
  const report = async (kind, ref) => {
    if (!member) return notify("로그인하고 신고해 주세요");
    const reason = typeof window !== "undefined" ? window.prompt("신고 사유를 적어 주세요 (광고·욕설·허위 정보 등)") : null;
    if (reason === null) return;
    const r = await communityApi.report(kind, ref, reason);
    notify(r.ok ? "신고가 접수됐어요. 운영팀이 확인할게요." : r.error);
  };
  const space = p.space_id && data?.byId[p.space_id];

  return (
    <Container className="py-8">
      <article style={{ maxWidth: 760, margin: "0 auto" }}>
        <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "커뮤니티", to: "/community" }, { name: BOARD_MAP[p.board]?.name || "게시판", to: "/community", query: { board: p.board } }]} />
        <BoardTag board={p.board} />
        <h1 style={{ fontSize: "clamp(21px, 3.6vw, 28px)", fontWeight: 900, color: C.ink, lineHeight: 1.35, margin: "12px 0 10px" }}>{p.title}</h1>
        <div className="flex items-center gap-3 flex-wrap" style={{ fontSize: 13, color: C.sub, paddingBottom: 16, borderBottom: `1px solid ${C.line}` }}>
          <Nick uid={p.uid} nickname={p.nickname} level={p.level} title={p.title_b} />
          <span>{ago(p.created)}</span>
          <span className="flex items-center gap-1"><Eye size={12} /> {p.views}</span>
          <span style={{ marginLeft: "auto" }} className="flex gap-3">
            {p.mine ? (
              <>
                <Link to={`/community/write?edit=${p.id}`} className="pv-link flex items-center gap-1" style={{ fontSize: 12.5 }}><Pencil size={12} /> 수정</Link>
                <button onClick={del} className="pv-link flex items-center gap-1" style={{ fontSize: 12.5, color: C.coral }}><Trash2 size={12} /> 삭제</button>
              </>
            ) : (
              <button onClick={() => report("post", p.id)} className="pv-link flex items-center gap-1" style={{ fontSize: 12.5, color: C.sub }}><Siren size={12} /> 신고</button>
            )}
          </span>
        </div>
        {space && (
          <Link to={`/space/${space.id}`} className="flex items-center gap-2" style={{ ...card, padding: "10px 14px", marginTop: 16, textDecoration: "none", color: C.text, fontSize: 13.5 }}>
            📍 <b>{space.n}</b> <span style={{ color: C.sub }}>{space.s} {space.g} · {space.kind.c3}</span> <ChevronRight size={14} style={{ marginLeft: "auto" }} />
          </Link>
        )}
        <div style={{ fontSize: 15.5, color: C.text, lineHeight: 1.85, padding: "22px 0", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{p.body}</div>
        <div className="flex justify-center" style={{ paddingBottom: 22, borderBottom: `1px solid ${C.line}` }}>
          <button className={`pv-btn ${res.liked ? "pv-primary" : "pv-ghost"}`} style={{ padding: "11px 26px", borderRadius: 999, fontSize: 14 }} onClick={like} disabled={p.mine}>
            <ThumbsUp size={15} /> 공감 {p.likes}
          </button>
        </div>
        <div style={{ marginTop: 24 }}>
          <div style={{ fontWeight: 900, fontSize: 16.5, color: C.ink, marginBottom: 12 }}>댓글 {res.comments.length}</div>
          {res.comments.map((cm) => (
            <div key={cm.id} style={{ ...card, borderRadius: 13, padding: "13px 16px", marginBottom: 8 }}>
              <div className="flex items-center gap-2">
                <Nick uid={cm.uid} nickname={cm.nickname} level={cm.level} title={cm.title_b} size={13} />
                <span style={{ fontSize: 11.5, color: C.sub }}>{ago(cm.created)}</span>
                <span style={{ marginLeft: "auto" }}>
                  {cm.mine
                    ? <button onClick={() => delC(cm.id)} className="pv-link" style={{ fontSize: 12, color: C.sub }}>삭제</button>
                    : <button onClick={() => report("comment", cm.id)} className="pv-link" style={{ fontSize: 12, color: C.sub }}>신고</button>}
                </span>
              </div>
              <div style={{ fontSize: 14, color: C.text, marginTop: 6, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{cm.body}</div>
            </div>
          ))}
          {member ? (
            <div className="flex gap-2" style={{ marginTop: 12 }}>
              <input className="pv-input" placeholder="댓글을 남겨 주세요 (+5P)" value={input} maxLength={1000} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && add()} aria-label="댓글" />
              <button className="pv-btn pv-primary" style={{ padding: "0 18px", borderRadius: 12, flexShrink: 0 }} onClick={add} disabled={busy} aria-label="댓글 등록"><Send size={15} /></button>
            </div>
          ) : (
            <Link to="/login" className="pv-btn pv-ghost w-full" style={{ marginTop: 12, padding: 12, borderRadius: 12 }}><LogIn size={15} /> 로그인하고 댓글 쓰기</Link>
          )}
        </div>
        <Link to="/community" className="pv-link flex items-center gap-1" style={{ fontSize: 13.5, marginTop: 24 }}><ChevronRight size={14} style={{ transform: "rotate(180deg)" }} /> 커뮤니티로</Link>
      </article>
    </Container>
  );
}

function confirmIt(msg) { return typeof window !== "undefined" ? window.confirm(msg) : false; }

/* ---------- 글쓰기·수정 ---------- */
export function WritePage() {
  const { member, memberReady, notify, data } = useApp();
  const { query, navigate } = useRoute();
  const editId = Number(query.edit) || 0;
  const [f, setF] = useState({ board: BOARD_MAP[query.board] ? query.board : "ask", title: "", body: "", space_id: query.space || "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useSEO({ title: editId ? "글 수정" : "글쓰기", description: "프빗 커뮤니티 글쓰기", path: "/community/write", noindex: true });

  useEffect(() => {
    if (!editId) return;
    communityApi.get(editId).then((r) => { if (r.ok && r.post.mine) setF({ board: r.post.board, title: r.post.title, body: r.post.body, space_id: r.post.space_id || "" }); });
  }, [editId]);

  if (memberReady && !member) {
    return <Container className="py-12"><Empty icon={LogIn} title="로그인이 필요해요" desc="회원만 글을 쓸 수 있어요. 가입하면 바로 100P를 드려요." action="로그인" to="/login" /></Container>;
  }
  const space = f.space_id && data?.byId[f.space_id];
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setErr(""); setBusy(true);
    const r = editId ? await communityApi.edit(editId, f) : await communityApi.write(f);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    track("post", { label: f.board });
    notify(editId ? "글을 고쳤어요" : "글을 올렸어요");
    navigate(`/community/post/${editId || r.id}`);
  };
  return (
    <Container className="py-8" style={{ maxWidth: 820 }}>
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: "커뮤니티", to: "/community" }, { name: editId ? "글 수정" : "글쓰기" }]} />
      <h1 style={{ fontSize: 26, fontWeight: 900, color: C.ink, margin: "4px 0 16px" }}>{editId ? "글 수정" : "글쓰기"}</h1>
      <form onSubmit={submit} style={{ ...card, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="flex flex-wrap gap-1.5">
          {BOARDS.map((b) => <button type="button" key={b.id} className={`pv-chip ${f.board === b.id ? "on" : ""}`} onClick={() => setF({ ...f, board: b.id })}>{b.name}</button>)}
        </div>
        <div style={{ fontSize: 12.5, color: C.sub, marginTop: -6 }}>{BOARD_MAP[f.board]?.desc}</div>
        {space && <div style={{ fontSize: 13.5, background: "#F7F8FB", borderRadius: 10, padding: "9px 12px" }}>📍 {space.n} ({space.s} {space.g}) 에 대한 글 <button type="button" className="pv-link" style={{ fontSize: 12, marginLeft: 6 }} onClick={() => setF({ ...f, space_id: "" })}>연결 해제</button></div>}
        <input className="pv-input" placeholder="제목 (2~80자)" value={f.title} maxLength={80} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="제목" />
        <textarea className="pv-input" placeholder={"내용을 적어 주세요 (10자 이상)\n\n• 개인정보(전화번호·주소)는 적지 말아 주세요\n• 광고·홍보성 글은 숨김 처리될 수 있어요\n• 300자 이상 정성 글은 보너스 10P"} value={f.body} maxLength={5000} onChange={(e) => setF({ ...f, body: e.target.value })} rows={12} style={{ resize: "vertical", lineHeight: 1.7 }} aria-label="내용" />
        <div className="flex items-center justify-between" style={{ fontSize: 12.5, color: C.sub }}>
          <span>{f.body.length.toLocaleString()} / 5,000자 {f.body.length >= 300 && <b style={{ color: C.violet }}>· 정성 글 보너스 대상</b>}</span>
          {err && <span style={{ color: C.coral, fontWeight: 700 }}>{err}</span>}
        </div>
        <div className="flex gap-2 justify-end">
          <Link to="/community" className="pv-btn pv-ghost" style={{ padding: "12px 18px", borderRadius: 12 }}>취소</Link>
          <button className="pv-btn pv-primary" disabled={busy} style={{ padding: "12px 22px", borderRadius: 12 }}><PenSquare size={16} /> {editId ? "수정하기" : "올리기 +20P"}</button>
        </div>
      </form>
    </Container>
  );
}
