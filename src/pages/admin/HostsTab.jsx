import React, { useEffect, useState } from "react";
import { CheckCircle2, MessageSquareWarning, XCircle, PauseCircle, PlayCircle, ExternalLink, Search, Copy, MessageSquare, Phone, MapPin } from "lucide-react";
import { C } from "../../styles/tokens.js";
import { useApp } from "../../lib/app-context.jsx";
import { adminApi } from "../../lib/member.js";
import { naverUrl } from "../../lib/data.js";
import { Modal } from "../../components/ui.jsx";
import { SpaceBadge } from "../../components/host-ui.jsx";
import { photoUrl, smsUrl, isPhoneDevice } from "../../lib/host.js";
import { FORMS, KEY_FIELDS, priceText, capText, hoursText, cancelText, amenLabels, cleanUrl, instaUrl, wonText } from "../../lib/host-model.js";
import { useReport } from "./useReport.js";

const box = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 18, padding: 16, minWidth: 0 };
const btn = { padding: "9px 14px", borderRadius: 10, fontSize: 13 };
const dt = (ms) => (ms ? new Date(ms + 9 * 3600000).toISOString().slice(0, 16).replace("T", " ") : "-");

const FIX = [
  "대표 사진을 공간 전체가 보이는 사진으로 바꿔주세요.",
  "사진을 5장 이상 올려주세요. 화장실과 입구 사진도 부탁드려요.",
  "주소에 층·호수를 적어주세요.",
  "네이버지도 주소를 넣어주세요. 상호와 위치 확인에 필요해요.",
  "예약 시간에 다른 팀과 공간을 함께 쓰지 않는지 소개에 적어주세요.",
  "요금 기준이 헷갈려요. 최소 이용 시간과 추가 요금을 적어주세요.",
];
const REJECT = ["프빗은 예약한 팀만 단독으로 쓰는 공간을 소개하고 있어, 이번에는 등록이 어렵습니다.", "입력하신 정보로 실제 운영 중인 공간을 확인하지 못했습니다."];

/* 호스트에게 보낼 문자 */
const smsText = (k, s, note) => ({
  approve: `[프빗] ${s.data.name} 확인이 끝났습니다. 지금부터 직접 관리하실 수 있어요.\nhttps://pvit.kr/space/${s.publicId}\n\n예약 요청 확인과 사진·요금 수정은 호스트 센터에서 하실 수 있습니다.\nhttps://pvit.kr/host/center`,
  fix: `[프빗] ${s.data.name} 신청 내용을 확인했습니다. 아래 부분만 보완해 주시면 바로 다시 확인하겠습니다.\n\n${note}\n\nhttps://pvit.kr/host/center`,
  reject: `[프빗] ${s.data.name} 신청해 주셔서 감사합니다.\n\n${note}`,
}[k]);

export function HostsTab() {
  const { notify } = useApp();
  const [status, setStatus] = useState("todo");
  const [term, setTerm] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => { const t = setTimeout(() => setQ(term.trim()), 400); return () => clearTimeout(t); }, [term]);
  const { data: r, loading, error, reload } = useReport("hosts", { status, q });
  const [act, setAct] = useState(null); // { s, k, note, done }
  const [busy, setBusy] = useState(false);

  const decide = async () => {
    setBusy(true);
    const x = await adminApi.post("hosts/decide", { id: act.s.id, decision: act.k, note: act.note });
    setBusy(false);
    if (!x.ok) return notify(x.error);
    if (act.k === "approve" && act.s.status === "live") { setAct(null); notify("확인 완료로 표시했어요"); reload(); return; }
    if (["pause", "resume"].includes(act.k)) { setAct(null); notify(act.k === "pause" ? "노출을 중지했어요" : "다시 노출해요"); reload(); return; }
    setAct({ ...act, done: true, mailed: x.mailed });
  };
  const close = () => { const d = act?.done; setAct(null); if (d) reload(); };
  const deal = async (d, st) => { const x = await adminApi.post("hosts/deal", { id: d.id, status: st }); notify(x.ok ? "처리했어요" : x.error); reload(); };
  const text = act && smsText(act.k, act.s, act.note);
  const NAME = { approve: act?.s.status === "live" ? "확인 완료" : "관리 요청 승인", fix: "보완 요청", reject: "입점 불가 안내", pause: "노출 중지", resume: "다시 노출" };

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5" style={{ marginBottom: 14 }}>
        {[["todo", "새 등록·확인할 것"], ["live", "노출 중"], ["fix", "보완 요청함"], ["draft", "작성 중"], ["paused", "노출 중지"], ["rejected", "입점 불가"], ["all", "전체"]].map(([k, l]) => (
          <button key={k} className={`pv-chip ${status === k ? "on" : ""}`} style={{ padding: "7px 13px", fontSize: 13 }} onClick={() => setStatus(k)}>{l} {k !== "all" && <span style={{ opacity: 0.6 }}>{r?.counts?.[k] || 0}</span>}</button>
        ))}
        <span style={{ position: "relative", marginLeft: "auto" }}><Search size={14} color={C.sub} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} /><input className="pv-input" aria-label="검색" style={{ padding: "8px 10px 8px 30px", fontSize: 13, width: 210 }} placeholder="공간·이메일·연락처" value={term} onChange={(e) => setTerm(e.target.value)} /></span>
      </div>
      {error && <div style={{ ...box, color: C.coral, fontWeight: 700, marginBottom: 12 }}>{error}</div>}
      {r?.deals?.some((d) => d.status === "review") && (
        <section style={{ ...box, marginBottom: 14 }}>
          <h2 style={{ fontSize: 15.5, fontWeight: 900, color: C.ink, margin: "0 0 6px" }}>핫딜 신청</h2>
          {r.deals.filter((d) => d.status === "review").map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-3" style={{ padding: "10px 0", borderTop: `1px solid ${C.line}`, fontSize: 13.5 }}>
              <span><b style={{ color: C.ink }}>{d.space_name}</b> · {d.title} · <s>{wonText(d.original)}</s> → <b style={{ color: C.coral }}>{wonText(d.sale)}</b> · {d.date_from}~{d.date_to}{d.cond && ` · ${d.cond}`}</span>
              <span className="flex gap-2"><button className="pv-btn pv-primary" style={btn} onClick={() => deal(d, "live")}>올리기</button><button className="pv-btn pv-ghost" style={btn} onClick={() => deal(d, "rejected")}>반려</button></span>
            </div>
          ))}
        </section>
      )}
      <div style={{ opacity: loading && r ? 0.55 : 1, display: "flex", flexDirection: "column", gap: 14 }}>
        {r && !r.list.length && <div style={{ ...box, padding: "36px 20px", textAlign: "center", color: C.sub }}>{status === "todo" ? "확인할 신청이 없어요. 새 신청이 들어오면 여기에 보여요." : "해당하는 공간이 없어요"}</div>}
        {r?.list.map((s) => <HostCard key={s.id} s={s} act={(k) => setAct({ s, k, note: "" })} />)}
      </div>

      <Modal open={!!act} onClose={close} title={act ? (act.done ? "호스트에게 알려주세요" : NAME[act.k]) : ""} width={520}>
        {act && !act.done && (
          <>
            <div style={{ fontWeight: 900, fontSize: 16, color: C.ink }}>{act.s.data.name}</div>
            {act.k === "approve" && <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6 }}>{act.s.status === "live" ? "이미 사이트에 노출 중인 공간이에요. 내용에 문제가 없으면 확인 완료로 표시합니다. 호스트에게는 따로 알리지 않아요." : "기존 공간을 이어받는 요청이에요. 승인하면 그 페이지가 이 호스트가 올린 내용으로 바뀌고 '호스트 인증' 뱃지가 붙습니다."}</p>}
            {act.k === "pause" && <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6 }}>사이트에서 내려갑니다. 사유를 적으면 호스트 센터에 보여요.</p>}
            {act.k === "resume" && <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6 }}>마지막으로 승인된 내용으로 다시 노출합니다.</p>}
            {["fix", "reject"].includes(act.k) && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, margin: "12px 0" }}>
                {(act.k === "fix" ? FIX : REJECT).map((t) => <button key={t} className="pv-btn pv-ghost" style={{ ...btn, justifyContent: "flex-start", textAlign: "left", whiteSpace: "normal", fontWeight: 600 }} onClick={() => setAct({ ...act, note: act.note.includes(t) ? act.note : [act.note.trim(), (act.k === "fix" ? "· " : "") + t].filter(Boolean).join("\n") })}>+ {t}</button>)}
              </div>
            )}
            {["fix", "reject", "pause"].includes(act.k) && <textarea className="pv-textarea" rows={5} maxLength={1000} aria-label="호스트에게 보여줄 내용" placeholder="호스트에게 그대로 보이는 글이에요" value={act.note} onChange={(e) => setAct({ ...act, note: e.target.value })} />}
            <button className="pv-btn pv-primary w-full" disabled={busy || (["fix", "reject"].includes(act.k) && !act.note.trim())} style={{ padding: 13, borderRadius: 12, fontSize: 14.5, marginTop: 12 }} onClick={decide}>{busy ? "처리 중…" : NAME[act.k]}</button>
          </>
        )}
        {act?.done && (
          <>
            <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6, margin: "0 0 10px" }}>{act.mailed ? <>처리했어요. <b>{act.s.email}</b>로 안내 메일을 보냈습니다. 문자도 보내면 더 빨리 확인해요.</> : "처리했어요. 이메일 알림이 꺼져 있으니 아래 문자를 보내주세요."}</p>
            <div style={{ background: C.bg, borderRadius: 12, padding: 14, fontSize: 13.5, lineHeight: 1.65, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{text}</div>
            <div className="flex flex-wrap gap-2" style={{ marginTop: 12 }}>
              {isPhoneDevice() && <a href={smsUrl(act.s.data.phone, text)} className="pv-btn pv-primary" style={btn}><MessageSquare size={14} /> 문자 보내기</a>}
              <button className="pv-btn pv-primary" style={btn} onClick={async () => { try { await navigator.clipboard.writeText(text); notify("문구를 복사했어요"); } catch { notify("복사하지 못했어요"); } }}><Copy size={14} /> 문구 복사</button>
              <span style={{ fontSize: 13.5, color: C.ink, fontWeight: 800, alignSelf: "center" }}>받는 번호 {act.s.data.phone}</span>
              <button className="pv-btn pv-ghost" style={{ ...btn, marginLeft: "auto" }} onClick={close}>닫기</button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

function HostCard({ s, act }) {
  const d = s.data;
  const [open, setOpen] = useState(s.status === "review" || s.recheck);
  const L = (v, label) => v && <a key={label} href={v} target="_blank" rel="noreferrer noopener" className="pv-link flex items-center gap-1" style={{ fontSize: 13 }}><ExternalLink size={12} /> {label}</a>;
  const rows = [
    ["유형", `${d.c1} / ${d.c3}`], ["이용 형태", FORMS.find((x) => x.id === d.form)?.name], ["주소", [d.addr, d.addrDetail].filter(Boolean).join(", ")],
    ["요금", priceText(d)], ["인원", capText(d)], ["운영", hoursText(d)], ["시설", amenLabels(d).join(", ")], ["환불", cancelText(d)],
    ["면적·주차", [d.area, d.parking].filter(Boolean).join(" · ")], ["오시는 길", d.route], ["추가 요금", [d.extra && `1인당 ${wonText(d.extra)}`, d.deposit && `보증금 ${wonText(d.deposit)}`, d.priceNote].filter(Boolean).join(" · ")], ["공개 전화", d.tel],
  ].filter(([, v]) => v);
  const LABEL = { name: "이름", c1: "종류", c3: "세부 종류", form: "이용 형태", addr: "주소", addrDetail: "상세 주소" };
  const diff = s.before ? KEY_FIELDS.filter((k) => LABEL[k] && String(s.before[k] ?? "") !== String(d[k] ?? "")) : [];
  return (
    <section style={box}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div style={{ minWidth: 0 }}>
          <div className="flex flex-wrap items-center gap-2"><SpaceBadge s={s.status} />{s.recheck && <span className="pv-status req">{s.before ? "확인 전" : "확인 전"}</span>}{s.status === "live" && !s.open && <span className="pv-status cancel">호스트가 숨김</span>}{s.claim && <span className="pv-status done">기존 공간 {s.claim}</span>}</div>
          <div style={{ fontWeight: 900, fontSize: 17, color: C.ink, marginTop: 6 }}>{d.name || "(이름 없음)"} <span style={{ fontWeight: 600, fontSize: 13, color: C.sub }}>{s.publicId}</span></div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1" style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>
            <span>{d.manager} · {d.phone ? <a href={`tel:${d.phone.replace(/[^0-9+]/g, "")}`} style={{ color: C.text, fontWeight: 700 }}><Phone size={11} style={{ display: "inline" }} /> {d.phone}</a> : "연락처 없음"} · {s.email}</span>
            <span>{s.submitted ? `신청 ${dt(s.submitted)}` : `수정 ${dt(s.updated)}`}</span>
            {s.bookings > 0 && <span>예약 요청 {s.bookings}건{s.waiting > 0 && <b style={{ color: C.coral }}> (미응답 {s.waiting})</b>}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(s.status === "review" || s.recheck) && <button className="pv-btn pv-primary" style={btn} onClick={() => act("approve")}><CheckCircle2 size={14} /> {s.status === "live" ? "확인 완료" : "승인"}</button>}
          {(s.status === "review" || s.recheck) && <button className="pv-btn pv-ghost" style={btn} onClick={() => act("fix")}><MessageSquareWarning size={14} /> 보완 요청</button>}
          {s.status === "review" && <button className="pv-btn pv-ghost" style={btn} onClick={() => act("reject")}><XCircle size={14} /> 입점 불가</button>}
          {s.status === "live" && <a href={`/space/${s.publicId}`} target="_blank" rel="noreferrer" className="pv-btn pv-ghost" style={btn}><ExternalLink size={14} /> 페이지</a>}
          {s.status === "live" && <button className="pv-btn pv-ghost" style={btn} onClick={() => act("pause")}><PauseCircle size={14} /> 노출 중지</button>}
          {s.status === "paused" && <button className="pv-btn pv-primary" style={btn} onClick={() => act("resume")}><PlayCircle size={14} /> 다시 노출</button>}
        </div>
      </div>
      {diff.length > 0 && <div style={{ background: "#FFF8E8", borderRadius: 12, padding: "10px 13px", marginTop: 12, fontSize: 13.5, lineHeight: 1.7 }}>{diff.map((k) => <div key={k}><b>{LABEL[k]}</b> <s style={{ color: C.sub }}>{s.before[k] || "없음"}</s> → <b style={{ color: C.ink }}>{d[k] || "없음"}</b></div>)}</div>}
      {s.note && <div style={{ background: C.bg, borderRadius: 12, padding: "10px 13px", marginTop: 12, fontSize: 13, whiteSpace: "pre-wrap", color: C.text }}><b>보낸 안내</b>{"\n"}{s.note}</div>}
      {s.photos.length > 0 && <div className="flex gap-2" style={{ overflowX: "auto", marginTop: 12, paddingBottom: 4 }}>{s.photos.map((p, i) => <a key={p} href={photoUrl(p)} target="_blank" rel="noreferrer" style={{ flexShrink: 0 }}><img src={photoUrl(p, true)} alt={`사진 ${i + 1}`} loading="lazy" style={{ width: 150, height: 104, objectFit: "cover", borderRadius: 10, display: "block" }} /></a>)}</div>}
      <button className="pv-link" style={{ fontSize: 13, marginTop: 10 }} onClick={() => setOpen(!open)}>{open ? "내용 접기" : "내용 보기"}</button>
      {open && (
        <div style={{ marginTop: 8 }}>
          <div className="flex flex-wrap gap-x-4 gap-y-2" style={{ marginBottom: 10 }}>
            {d.name && <a href={naverUrl(`${d.name} ${d.sigungu || ""}`)} target="_blank" rel="noreferrer" className="pv-link flex items-center gap-1" style={{ fontSize: 13 }}><MapPin size={12} /> 네이버지도에서 상호 확인</a>}
            {L(cleanUrl(d.naver), "호스트가 넣은 네이버지도")}{L(cleanUrl(d.reserve), "예약 페이지")}{L(cleanUrl(d.home), "홈페이지")}{L(instaUrl(d.insta), "인스타그램")}{L(cleanUrl(d.kakao), "카카오 채널")}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
            {rows.map(([k, v]) => <div key={k} className="flex gap-3" style={{ fontSize: 13.5, padding: "7px 0", borderTop: `1px solid ${C.line}` }}><span style={{ width: 70, flexShrink: 0, color: C.sub, fontWeight: 700 }}>{k}</span><span style={{ color: C.ink, minWidth: 0, overflowWrap: "anywhere", lineHeight: 1.5 }}>{v}</span></div>)}
          </div>
          {d.intro && <div style={{ background: C.bg, borderRadius: 12, padding: "12px 14px", marginTop: 10, fontSize: 13.5, lineHeight: 1.7, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{d.intro}</div>}
        </div>
      )}
    </section>
  );
}
