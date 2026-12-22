import React, { useEffect, useState } from "react";
import { MessageCircle, ThumbsUp, PenSquare, LogIn, Siren } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { communityApi, ago } from "../lib/game.js";
import { track } from "../lib/track.js";
import { Nick, Stars } from "./game-ui.jsx";

const PURPOSES = ["데이트", "가족", "친구", "회사·팀", "혼자", "기념일", "기타"];
const card = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16 };

/* 공간 상세 — 회원 후기 (공간당 1인 1후기, 수정 가능) */
export function Reviews({ space }) {
  const { member, notify } = useApp();
  const [res, setRes] = useState(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ rating: 0, body: "", purpose: "", visit: "" });
  const [busy, setBusy] = useState(false);
  const load = () => communityApi.reviews(space.id).then(setRes);
  useEffect(() => { setRes(null); setOpen(false); load(); }, [space.id]);

  const mine = res?.ok ? res.list.find((r) => r.mine) : null;
  const startWrite = () => {
    if (!member) return notify("로그인하고 후기를 남겨 주세요");
    if (mine) setF({ rating: mine.rating, body: mine.body, purpose: mine.purpose || "", visit: mine.visit || "" });
    setOpen(true);
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!f.rating) return notify("별점을 골라 주세요");
    if (f.body.trim().length < 20) return notify("후기는 20자 이상 써 주세요");
    setBusy(true);
    const r = await communityApi.review({ space_id: space.id, ...f });
    setBusy(false);
    if (!r.ok) return notify(r.error);
    track("review", { ref: space.id, value: f.rating });
    notify(r.updated ? "후기를 고쳤어요" : "후기를 남겼어요. 고마워요!");
    setOpen(false); load();
  };
  const helpful = async (id) => {
    if (!member) return notify("로그인하고 눌러 주세요");
    const r = await communityApi.helpful(id);
    if (!r.ok) return notify(r.error);
    load();
  };
  const report = async (id) => {
    if (!member) return notify("로그인하고 신고해 주세요");
    const reason = window.prompt("신고 사유를 적어 주세요");
    if (reason === null) return;
    const r = await communityApi.report("review", id, reason);
    notify(r.ok ? "신고가 접수됐어요" : r.error);
  };

  const offline = res && !res.ok;
  const list = res?.ok ? res.list : [];
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; });

  return (
    <section style={{ marginTop: 26 }} id="reviews">
      <div className="flex items-center justify-between flex-wrap gap-2" style={{ marginBottom: 10 }}>
        <h2 style={{ fontSize: 19, fontWeight: 900, color: C.ink, margin: 0 }}>
          이용 후기 {res?.ok && res.count > 0 && <span style={{ fontSize: 15, color: C.sub }}>{res.count}</span>}
        </h2>
        {!offline && (
          <button onClick={startWrite} className="pv-btn pv-ghost" style={{ padding: "8px 14px", borderRadius: 11, fontSize: 13 }}>
            <PenSquare size={14} /> {mine ? "내 후기 고치기" : "후기 쓰기 +30P"}
          </button>
        )}
      </div>

      {res?.ok && res.count > 0 && (
        <div className="flex items-center gap-5 flex-wrap" style={{ ...card, padding: "14px 18px", marginBottom: 10 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 30, fontWeight: 900, color: C.ink, lineHeight: 1 }}>{res.avg?.toFixed(1)}</div>
            <Stars value={res.avg || 0} size={14} />
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            {[5, 4, 3, 2, 1].map((n) => {
              const c = res.dist[n] || 0;
              return (
                <div key={n} className="flex items-center gap-2" style={{ fontSize: 12, color: C.sub }}>
                  <span style={{ width: 22 }}>{n}점</span>
                  <div style={{ flex: 1, height: 6, background: "#EEF0F6", borderRadius: 9 }}><div style={{ width: `${(c / res.count) * 100}%`, height: "100%", background: "#F5B400", borderRadius: 9 }} /></div>
                  <span style={{ width: 20, textAlign: "right" }}>{c}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {open && (
        <form onSubmit={submit} style={{ ...card, padding: 16, marginBottom: 10, display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="flex items-center gap-3"><span style={{ fontWeight: 800, fontSize: 14 }}>별점</span><Stars value={f.rating} size={26} onChange={(n) => setF({ ...f, rating: n })} /></div>
          <div className="flex flex-wrap gap-1.5">
            {PURPOSES.map((p) => <button type="button" key={p} className={`pv-chip ${f.purpose === p ? "on" : ""}`} style={{ padding: "6px 11px", fontSize: 12.5 }} onClick={() => setF({ ...f, purpose: f.purpose === p ? "" : p })}>{p}</button>)}
            <select className="pv-select" style={{ width: "auto", padding: "6px 10px", fontSize: 12.5 }} value={f.visit} onChange={(e) => setF({ ...f, visit: e.target.value })} aria-label="방문 월">
              <option value="">방문 월</option>
              {months.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <textarea className="pv-input" rows={5} maxLength={2000} placeholder="프라이빗했는지(다른 팀과 마주쳤는지), 청결, 시설, 가격 대비 만족도를 솔직하게 적어 주세요. 20자 이상" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} style={{ lineHeight: 1.65 }} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="pv-btn pv-ghost" style={{ padding: "10px 16px", borderRadius: 11 }}>취소</button>
            <button disabled={busy} className="pv-btn pv-primary" style={{ padding: "10px 18px", borderRadius: 11 }}>{mine ? "수정" : "등록"}</button>
          </div>
        </form>
      )}

      {list.map((r) => (
        <div key={r.id} style={{ ...card, padding: "14px 16px", marginBottom: 8 }}>
          <div className="flex items-center gap-2 flex-wrap">
            <Stars value={r.rating} size={13} />
            <Nick uid={r.uid} nickname={r.nickname} level={r.level} title={r.title_b} size={13} />
            {r.purpose && <span className="pv-chip" style={{ padding: "2px 8px", fontSize: 11 }}>{r.purpose}</span>}
            <span style={{ fontSize: 11.5, color: C.sub, marginLeft: "auto" }}>{r.visit ? `${r.visit} 방문 · ` : ""}{ago(r.created)}</span>
          </div>
          <div style={{ fontSize: 14, color: C.text, marginTop: 8, lineHeight: 1.7, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{r.body}</div>
          {r.reply && <div style={{ background: C.violetSoft, borderRadius: 12, padding: "10px 13px", marginTop: 10, fontSize: 13.5, color: C.text, lineHeight: 1.65, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><b style={{ color: C.violet }}>호스트 답글</b>{"\n"}{r.reply}</div>}
          <div className="flex items-center gap-3" style={{ marginTop: 8 }}>
            <button onClick={() => helpful(r.id)} disabled={r.mine} className="pv-link flex items-center gap-1" style={{ fontSize: 12.5, color: r.helpedByMe ? C.violet : C.sub }}><ThumbsUp size={12} /> 도움돼요 {r.helpful}</button>
            {!r.mine && <button onClick={() => report(r.id)} className="pv-link flex items-center gap-1" style={{ fontSize: 12, color: C.sub }}><Siren size={11} /> 신고</button>}
          </div>
        </div>
      ))}

      {(offline || (res?.ok && res.count === 0)) && !open && (
        <div style={{ background: "#fff", border: `1.5px dashed ${C.line}`, borderRadius: 16, padding: "26px 20px", textAlign: "center" }}>
          <MessageCircle size={26} color={C.sub} style={{ margin: "0 auto 8px" }} />
          <div style={{ fontWeight: 800, fontSize: 15, color: C.ink }}>아직 등록된 후기가 없어요</div>
          <div style={{ fontSize: 13.5, color: C.sub, marginTop: 5 }}>다녀오셨다면 첫 후기를 남겨 주세요. 첫 후기 뱃지와 30P를 드려요.</div>
          {offline ? null : member ? (
            <button onClick={startWrite} className="pv-btn pv-primary" style={{ padding: "10px 20px", borderRadius: 11, fontSize: 13.5, marginTop: 14 }}><PenSquare size={14} /> 첫 후기 쓰기</button>
          ) : (
            <Link to="/login" className="pv-btn pv-ghost" style={{ padding: "10px 20px", borderRadius: 11, fontSize: 13.5, marginTop: 14 }}><LogIn size={14} /> 로그인하고 후기 쓰기</Link>
          )}
        </div>
      )}
      <div style={{ fontSize: 12, color: C.sub, marginTop: 8 }}>
        이 공간 이야기를 더 나누고 싶다면 <Link to={`/community/write?board=visit&space=${space.id}`} className="pv-link">커뮤니티에 글쓰기</Link>
      </div>
    </section>
  );
}
