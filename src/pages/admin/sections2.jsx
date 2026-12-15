import React, { useEffect, useState } from "react";
import { EyeOff, Eye, Ban, Coins, CheckCircle2, ExternalLink } from "lucide-react";
import { C } from "../../styles/tokens.js";
import { useApp } from "../../lib/app-context.jsx";
import { adminApi } from "../../lib/member.js";
import { LineChart, Columns, BarList, Stat, fmt } from "../../components/charts.jsx";
import { useReport } from "./useReport.js";
import { Card, Group, State, Table, downloadCsv, DlBtn, Trend } from "./sections.jsx";
import { ACTION, LANG, SOURCE } from "./labels.js";
import { LEVELS, BOARD_MAP } from "../../content/game.js";

const ago = (ts) => {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return `${s}초 전`;
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  return new Date(ts).toLocaleDateString("ko-KR");
};

/* =========================================================
   참여·게임 KPI
   ========================================================= */
export function EngagementTab({ from, to }) {
  const { data: r, loading, error } = useReport("engagement", { from, to });
  return (
    <State loading={loading} error={error} data={r}>
      {r && <Engagement r={r} />}
    </State>
  );
}

function Engagement({ r }) {
  const t = r.totals || {};
  const levelRows = LEVELS.map((l) => ({ label: `Lv.${l.lv} ${l.name}`, value: r.levels.find((x) => x.level === l.lv)?.n || 0 }));
  const actRows = r.actions.map((a) => ({ label: ACTION[a.action] || a.action, value: a.pts || 0, extra: `${fmt.n(a.n)}회 · ${fmt.n(a.users)}명` }));
  return (
    <>
      <Group label="활성 사용자 (오늘 기준, 기간 선택과 무관)" cols="grid-cols-2 md:grid-cols-4">
        <Stat label="방문자 DAU" value={r.visitors.dau} sub={`WAU ${fmt.n(r.visitors.wau)} · MAU ${fmt.n(r.visitors.mau)}`} help="오늘·7일·30일 동안 들어온 서로 다른 방문자" />
        <Stat label="방문자 고착도" value={r.visitors.stickiness} display={`${r.visitors.stickiness}%`} sub="DAU ÷ MAU" />
        <Stat label="활동 회원 DAU" value={r.members.dau} sub={`WAU ${fmt.n(r.members.wau)} · MAU ${fmt.n(r.members.mau)}`} help="포인트가 기록된 회원(출석·글·댓글·둘러보기 등)" />
        <Stat label="회원 고착도" value={r.members.stickiness} display={`${r.members.stickiness}%`} sub="활동 회원 DAU ÷ MAU" />
      </Group>
      <Group label="선택 기간 커뮤니티·게임" cols="grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="새 글" value={t.posts || 0} />
        <Stat label="새 댓글" value={t.comments || 0} />
        <Stat label="새 후기" value={t.reviews || 0} sub={t.rating ? `평균 ★${(Math.round(t.rating * 10) / 10).toFixed(1)}` : ""} />
        <Stat label="공감·도움돼요" value={t.reactions || 0} />
        <Stat label="처리 대기 신고" value={t.openReports || 0} goodUp={false} />
        <Stat label="누적 포인트" value={t.totalPoints || 0} display={fmt.compact(t.totalPoints || 0)} sub={`프로필 ${fmt.n(t.profiles)}명`} />
      </Group>

      <Trend trend={r.days} metrics={[["users", "활동 회원"], ["checkins", "출석"], ["posts", "글"], ["comments", "댓글"], ["reviews", "후기"], ["pts", "지급 포인트"]]} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4" style={{ marginTop: 16 }}>
        <Card title="활동별 지급 포인트" sub="어떤 활동이 참여를 끌고 있는지"
          action={<DlBtn onClick={() => downloadCsv(`pvit-points-${r.from}_${r.to}.csv`, ["활동", "횟수", "회원 수", "포인트"], r.actions.map((a) => [ACTION[a.action] || a.action, a.n, a.users, a.pts]))} />}>
          <BarList rows={actRows} />
        </Card>
        <Card title="등급 분포" sub="현재 회원 등급별 인원">
          <Columns data={levelRows.map((x) => ({ label: x.label, short: x.label.split(" ")[0], value: x.value }))} name="회원 수" />
          <div style={{ fontSize: 12, color: C.sub, marginTop: 8 }}>{levelRows.map((x) => `${x.label} ${x.value}명`).join(" · ")}</div>
        </Card>
        <Card title="가입 주차별 재활동률 (코호트)" sub="가입한 주의 회원 중 1~4주 뒤에도 활동한 비율">
          <Table columns={[
            { key: "wk", label: "가입 주" }, { key: "n", label: "가입", align: "right" },
            ...["w1", "w2", "w3", "w4"].map((k, i) => ({ key: k, label: `${i + 1}주 후`, align: "right", render: (x) => x.n ? `${fmt.pct(x[k] / x.n, 0)} (${x[k]})` : "-" })),
          ]} rows={r.cohorts.map((c) => ({ ...c, _key: c.wk }))} empty="가입 회원이 생기면 표시돼요" />
        </Card>
        <Card title="연속 출석 현황" sub="어제·오늘 출석한 회원의 연속 일수">
          <BarList rows={["30일+", "7~29일", "3~6일", "1~2일"].map((b) => ({ label: b, value: r.streaks.find((x) => x.b === b)?.n || 0 }))} />
        </Card>
      </div>

      <Card title="포인트 상위 회원" sub="운영자 지급·차감과 활동 제한은 여기서" style={{ marginTop: 16 }}>
        <MemberActions rows={r.top} />
      </Card>
    </>
  );
}

function MemberActions({ rows }) {
  const { notify } = useApp();
  const [list, setList] = useState(rows);
  const [uid, setUid] = useState("");
  const [pts, setPts] = useState("");
  const [memo, setMemo] = useState("");
  useEffect(() => setList(rows), [rows]);
  const give = async (e) => {
    e.preventDefault();
    const r = await adminApi.post("points", { uid: Number(uid), pts: Number(pts), memo });
    if (!r.ok) return notify(r.error);
    notify(`회원 #${uid}에게 ${pts}P 반영 (현재 ${fmt.n(r.points)}P)`);
    setPts(""); setMemo("");
  };
  const ban = async (u, on) => {
    if (on && !window.confirm(`회원 #${u.uid}(${u.nickname})의 글·댓글·후기 작성을 제한할까요?`)) return;
    const r = await adminApi.post("ban", { uid: u.uid, on });
    if (!r.ok) return notify(r.error);
    setList(list.map((x) => (x.uid === u.uid ? { ...x, banned: on ? 1 : 0 } : x)));
    notify(on ? "활동을 제한했어요" : "제한을 풀었어요");
  };
  return (
    <>
      <form onSubmit={give} className="flex flex-wrap gap-2" style={{ marginBottom: 14 }}>
        <input className="pv-input" style={{ width: 110 }} placeholder="회원 번호" value={uid} onChange={(e) => setUid(e.target.value.replace(/\D/g, ""))} aria-label="회원 번호" />
        <input className="pv-input" style={{ width: 120 }} placeholder="+100 / -50" value={pts} onChange={(e) => setPts(e.target.value.replace(/[^\d-]/g, ""))} aria-label="포인트" />
        <input className="pv-input" style={{ flex: 1, minWidth: 180 }} placeholder="사유 (예: 정보 수정 제보 감사)" value={memo} onChange={(e) => setMemo(e.target.value)} aria-label="사유" />
        <button className="pv-btn pv-primary" style={{ padding: "10px 16px", borderRadius: 11 }} disabled={!uid || !pts}><Coins size={15} /> 포인트 반영</button>
      </form>
      <Table columns={[
        { key: "uid", label: "번호", align: "right" },
        { key: "nickname", label: "닉네임", render: (x) => <a href={`/u/${x.uid}`} target="_blank" rel="noreferrer" style={{ color: C.text, fontWeight: 700 }}>{x.nickname || "(탈퇴)"}</a> },
        { key: "email", label: "이메일", max: 200 },
        { key: "level", label: "등급", align: "right", render: (x) => `Lv.${x.level}` },
        { key: "points", label: "포인트", align: "right", render: (x) => fmt.n(x.points) },
        { key: "streak", label: "연속 출석", align: "right" },
        { key: "banned", label: "상태", sort: false, render: (x) => x.banned
          ? <button className="pv-btn pv-ghost" style={{ padding: "4px 9px", borderRadius: 8, fontSize: 12, color: C.coral }} onClick={() => ban(x, false)}><Ban size={12} /> 제한 중 · 풀기</button>
          : <button className="pv-btn pv-ghost" style={{ padding: "4px 9px", borderRadius: 8, fontSize: 12 }} onClick={() => ban(x, true)}><Ban size={12} /> 제한</button> },
      ]} rows={list.map((x) => ({ ...x, _key: x.uid }))} empty="아직 활동한 회원이 없어요" />
    </>
  );
}

/* =========================================================
   커뮤니티 관리
   ========================================================= */
const KINDS = [["posts", "글"], ["comments", "댓글"], ["reviews", "후기"], ["reports", "신고"]];
export function CommunityAdminTab({ query, go }) {
  const { notify, data } = useApp();
  const kind = KINDS.find((k) => k[0] === query.kind) ? query.kind : "posts";
  const status = query.status || "";
  const { data: r, loading, error, reload } = useReport("community", { kind, status, page: query.page });
  const act = async (k, id, st) => {
    const res = await adminApi.post("moderate", { kind: k, id, status: st });
    if (!res.ok) return notify(res.error);
    notify("반영했어요"); reload();
  };
  const statusOpts = kind === "reports" ? [["", "전체"], ["open", "대기"], ["done", "처리"], ["dismissed", "기각"]] : [["", "전체"], ["ok", "공개"], ["hidden", "숨김"], ["deleted", "작성자 삭제"]];
  const single = { posts: "post", comments: "comment", reviews: "review", reports: "report" }[kind];
  const link = (x) => kind === "posts" ? `/community/post/${x.id}` : kind === "comments" ? `/community/post/${x.post_id}` : kind === "reviews" ? `/space/${x.space_id}#reviews`
    : x.kind === "post" ? `/community/post/${x.ref}` : x.kind === "review" ? null : null;

  return (
    <>
      <div className="flex flex-wrap gap-1.5" style={{ marginBottom: 10 }}>
        {KINDS.map(([k, l]) => <button key={k} className={`pv-chip ${kind === k ? "on" : ""}`} onClick={() => go({ kind: k, status: undefined, page: undefined })}>{l}</button>)}
        <span style={{ width: 12 }} />
        {statusOpts.map(([k, l]) => <button key={k} className={`pv-chip ${status === k ? "on" : ""}`} style={{ padding: "6px 11px", fontSize: 12.5 }} onClick={() => go({ status: k || undefined, page: undefined })}>{l}</button>)}
      </div>
      <State loading={loading} error={error} data={r}>
        {r && (
          <Card>
            <Table columns={[
              { key: "id", label: "번호", align: "right" },
              ...(kind === "posts" ? [{ key: "board", label: "게시판", render: (x) => BOARD_MAP[x.board]?.name || x.board }, { key: "title", label: "제목", max: 260 }] : []),
              ...(kind === "reviews" ? [{ key: "space_id", label: "공간", render: (x) => data.byId[x.space_id]?.n || x.space_id, max: 180 }, { key: "rating", label: "별점", align: "right" }] : []),
              ...(kind === "reports" ? [{ key: "kind", label: "대상", render: (x) => `${{ post: "글", comment: "댓글", review: "후기" }[x.kind] || x.kind} #${x.ref}` }, { key: "reason", label: "사유", max: 260, wrap: true }] : [{ key: "body", label: "내용", max: 320, wrap: true }]),
              { key: "nickname", label: kind === "reports" ? "신고자" : "작성자", render: (x) => x.nickname ? `${x.nickname} (#${x.uid})` : `(탈퇴) #${x.uid}` },
              { key: "created", label: "작성", render: (x) => ago(x.created), sortValue: (x) => x.created },
              { key: "status", label: "상태" },
              { key: "_act", label: "관리", sort: false, render: (x) => (
                <span className="flex gap-1">
                  {link(x) && <a href={link(x)} target="_blank" rel="noreferrer" className="pv-btn pv-ghost" style={{ padding: "4px 8px", borderRadius: 8, fontSize: 12 }}><ExternalLink size={12} /></a>}
                  {kind === "reports" ? (
                    <>
                      <button className="pv-btn pv-ghost" style={{ padding: "4px 8px", borderRadius: 8, fontSize: 12 }} onClick={() => act(x.kind, Number(x.ref), "hidden").then(() => act("report", x.id, "done"))}><EyeOff size={12} /> 대상 숨김</button>
                      <button className="pv-btn pv-ghost" style={{ padding: "4px 8px", borderRadius: 8, fontSize: 12 }} onClick={() => act("report", x.id, "dismissed")}><CheckCircle2 size={12} /> 기각</button>
                    </>
                  ) : x.status === "hidden" ? (
                    <button className="pv-btn pv-ghost" style={{ padding: "4px 8px", borderRadius: 8, fontSize: 12 }} onClick={() => act(single, x.id, "ok")}><Eye size={12} /> 복구</button>
                  ) : x.status === "ok" ? (
                    <button className="pv-btn pv-ghost" style={{ padding: "4px 8px", borderRadius: 8, fontSize: 12, color: C.coral }} onClick={() => act(single, x.id, "hidden")}><EyeOff size={12} /> 숨김</button>
                  ) : null}
                </span>
              ) },
            ]} rows={r.list.map((x) => ({ ...x, _key: x.id }))} empty="해당하는 항목이 없어요" />
            <div className="flex justify-between" style={{ marginTop: 12 }}>
              <button className="pv-btn pv-ghost" disabled={r.page <= 1} style={{ padding: "7px 12px", borderRadius: 9, fontSize: 13 }} onClick={() => go({ page: r.page - 1 })}>← 이전</button>
              <span style={{ fontSize: 13, color: C.sub }}>{r.page}쪽</span>
              <button className="pv-btn pv-ghost" disabled={r.list.length < 50} style={{ padding: "7px 12px", borderRadius: 9, fontSize: 13 }} onClick={() => go({ page: r.page + 1 })}>다음 →</button>
            </div>
          </Card>
        )}
      </State>
    </>
  );
}

/* =========================================================
   실시간 · 언어 · AI 유입
   ========================================================= */
export function LiveTab({ from, to }) {
  const { data: rt, loading, error, reload } = useReport("realtime", {});
  const { data: lc } = useReport("locales", { from, to });
  const { data: tr } = useReport("traffic", { from, to });
  useEffect(() => { const t = setInterval(reload, 30000); return () => clearInterval(t); }, [reload]);
  const aiKeys = ["chatgpt", "perplexity", "claude", "gemini", "copilot", "ai_kr"];
  const aiRows = (tr?.sources || []).filter((s) => aiKeys.includes(s.k)).map((s) => ({ label: SOURCE[s.k] || s.k, value: s.n }));
  return (
    <State loading={loading} error={error} data={rt}>
      {rt && (
        <>
          <Group label="지금 사이트에 있는 사람 (30초마다 갱신)" cols="grid-cols-2 md:grid-cols-4">
            <Stat label="최근 5분 접속" value={rt.now5} />
            <Stat label="최근 30분 접속" value={rt.now30} />
          </Group>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <Card title="분당 접속자 (최근 30분)">
              <Columns data={rt.perMin.map((m) => ({ label: m.m === 0 ? "지금" : `${m.m}분 전`, short: m.m === 0 ? "지금" : `-${m.m}`, value: m.n }))} name="접속자" labelEvery={5} />
            </Card>
            <Card title="지금 많이 보는 페이지">
              <BarList rows={rt.pages.map((p) => ({ label: p.path, value: p.n, href: p.path, external: true }))} empty="최근 30분 동안 방문이 없어요" />
            </Card>
          </div>
          <Card title="실시간 활동" sub="최근 30분, 최신순" style={{ marginTop: 16 }}>
            <Table columns={[
              { key: "ts", label: "시각", render: (x) => ago(x.ts), sortValue: (x) => x.ts },
              { key: "type", label: "행동" }, { key: "label", label: "세부" }, { key: "path", label: "페이지", max: 260 },
              { key: "device", label: "기기" }, { key: "src", label: "유입", render: (x) => SOURCE[x.src] || x.src },
            ]} rows={rt.feed.map((x, i) => ({ ...x, _key: i }))} empty="최근 30분 동안 활동이 없어요" />
          </Card>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4" style={{ marginTop: 16 }}>
            <Card title="언어별 방문" sub={`${from} ~ ${to} · 외국어 페이지(/en /zh /ja) 기준`}>
              <BarList rows={(lc?.rows || []).map((x) => ({ label: LANG[x.lang] || x.lang, value: x.pv, extra: `방문자 ${fmt.n(x.uv)}` }))} />
              {lc?.pages?.length > 0 && <div style={{ marginTop: 14 }}><BarList rows={lc.pages.map((p) => ({ label: p.path, value: p.pv, href: p.path, external: true }))} limit={10} /></div>}
            </Card>
            <Card title="AI 서비스에서 들어온 방문" sub="ChatGPT·퍼플렉시티·Claude·제미나이 등에서 링크를 눌러 온 방문 (GEO 성과)">
              <BarList rows={aiRows} empty="아직 AI 서비스에서 들어온 방문이 없어요. 방문·유입 탭의 유입 경로에서도 확인할 수 있어요." />
            </Card>
          </div>
        </>
      )}
    </State>
  );
}

export { LineChart };
