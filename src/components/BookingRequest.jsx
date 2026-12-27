import React, { useState } from "react";
import { CalendarDays, Copy, MapPin, Phone, CheckCircle2, Info, ExternalLink } from "lucide-react";
import { C } from "../styles/tokens.js";
import { useApp } from "../lib/app-context.jsx";
import { fmtPhone } from "../lib/host-model.js";
import { telUrl } from "../lib/data.js";
import { makeRef, postApi } from "../lib/store.js";
import { emitReward } from "../lib/game.js";
import { Modal, Field, SpaceImg } from "./ui.jsx";
import { track, trackClick } from "../lib/track.js";

const HOURS = Array.from({ length: 16 }, (_, i) => `${String(i + 8).padStart(2, "0")}:00`);

/* 고객 → 호스트 예약 요청. 자체 결제 전까지는 '요청서' 를 만들어 호스트 센터와 서버(API)에 전달하고,
   미인증 공간이면 요청 내용을 복사해 공식 채널로 직접 문의할 수 있게 한다. */
export function BookingRequest({ space, open, onClose }) {
  const { notify } = useApp();
  const verified = space.grade === "A" || space.grade === "B";
  const minDate = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); // 한국 날짜
  const [f, setF] = useState({ date: "", start: "19:00", hours: 3, people: 4, purpose: space.kind.tags[0] || "", name: "", phone: "", memo: "", agree: false });
  const [err, setErr] = useState({});
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const validate = () => {
    const e = {};
    if (!f.date) e.date = "이용 날짜를 선택해 주세요";
    if (!f.name.trim()) e.name = "이름을 입력해 주세요";
    if (!/^[0-9\-+ ]{9,}$/.test(f.phone)) e.phone = "연락 가능한 번호를 입력해 주세요";
    if (!f.agree) e.agree = "예약 요청 전달을 위한 정보 제공에 동의해 주세요";
    setErr(e);
    return Object.keys(e).length === 0;
  };

  const summary = (ref) =>
    `[프빗 예약 요청 ${ref}]\n공간: ${space.n} (${space.s} ${space.g})\n일시: ${f.date} ${f.start} 부터 ${f.hours}시간\n인원: ${f.people}명 / 목적: ${f.purpose}\n이름: ${f.name} / 연락처: ${f.phone}\n요청사항: ${f.memo || "없음"}`;

  const submit = async () => {
    if (!validate()) return;
    setBusy(true);
    const ref = makeRef("BK");
    const payload = { ref, spaceId: space.id, spaceName: space.n, region: `${space.s} ${space.g}`, ...f, createdAt: new Date().toISOString(), verified };
    const r = await postApi("/api/booking/request", payload);
    setBusy(false);
    if (!r.ok) return setErr({ form: r.error });
    track("booking", { ref: space.id });
    if (r && r.game) emitReward(r.game, "예약 요청");
    setDone({ ref, stored: r.stored, delivered: r.delivered });
  };

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); notify("요청 내용을 복사했어요"); } catch { notify("복사가 지원되지 않는 브라우저예요"); }
  };

  return (
    <Modal open={open} onClose={onClose} title={done ? (done.stored || done.delivered ? "예약 요청 완료" : "예약 요청서") : "예약 요청"} width={576}>
      {done ? (
        <div className="pv-up pv-request-done" role="status">
          <div style={{ textAlign: "center", padding: "6px 0 16px" }}>
            <span style={{ width: 58, height: 58, borderRadius: 999, display: "grid", placeItems: "center", background: "rgba(18,183,106,.12)", margin: "0 auto 12px" }}><CheckCircle2 size={28} color={C.green} /></span>
            <div style={{ fontWeight: 630, fontSize: 18, color: C.ink }}>요청번호 {done.ref}</div>
            <div style={{ fontSize: 13.5, color: C.sub, marginTop: 6, lineHeight: 1.6 }}>
              {!done.stored && !done.delivered
                ? "입력한 내용을 확인하고 아래에서 요청서를 복사하세요."
                : done.delivered
                ? "호스트에게 요청이 전달됐어요. 확인하고 적어주신 번호로 연락드릴 거예요."
                : verified
                ? "요청이 접수됐어요. 담당자가 확인하고 적어주신 번호로 연락드릴게요. 급하시면 아래 버튼으로 바로 문의하셔도 됩니다."
                : "이 공간은 아직 호스트 인증 전이라 직접 전달이 되지 않습니다. 아래 요청 내용을 복사해 네이버지도·전화로 문의해 주세요. "}
            </div>
          </div>
          <pre style={{ background: "#f6f6f8", borderRadius: 8, padding: 16, fontSize: 14, overflowWrap: "anywhere", lineHeight: 1.6, whiteSpace: "pre-wrap", color: C.text, fontFamily: "inherit", margin: 0 }}>{summary(done.ref)}</pre>
          <div className="grid grid-cols-2 gap-2" style={{ marginTop: 12 }}>
            <button className="pv-btn pv-ghost" style={{ padding: 12, borderRadius: 8, fontSize: 13.5 }} onClick={() => copy(summary(done.ref))}><Copy size={14} /> 내용 복사</button>
            <a onClick={() => trackClick("naver", space.id)} href={space.naver} target="_blank" rel="noopener noreferrer nofollow" className="pv-btn pv-naver" style={{ padding: 12, borderRadius: 8, fontSize: 13.5 }}><MapPin size={14} /> 네이버지도</a>
            {space.tel && <a onClick={() => trackClick("tel", space.id)} href={telUrl(space.tel)} className="pv-btn pv-ghost" style={{ padding: 12, borderRadius: 8, fontSize: 13.5 }}><Phone size={14} /> 전화 문의</a>}
            {space.reserve && <a onClick={() => trackClick("reserve", space.id)} href={space.reserve} target="_blank" rel="noopener noreferrer nofollow" className="pv-btn pv-primary" style={{ padding: 12, borderRadius: 8, fontSize: 13.5 }}><ExternalLink size={14} /> 예약 페이지</a>}
          </div>
          {!done.stored && (
            <div style={{ fontSize: 12, color: C.sub, marginTop: 10, display: "flex", gap: 6 }}><Info size={13} style={{ flexShrink: 0, marginTop: 2 }} /> 요청이 저장되지 않았습니다. 위 내용을 복사해 공간에 직접 문의해 주세요.</div>
          )}
          <button className="pv-btn pv-ink w-full" style={{ padding: 13, borderRadius: 8, fontSize: 14.5, marginTop: 12 }} onClick={onClose}>닫기</button>
        </div>
      ) : (
        <div className="pv-request">
          <div className="pv-request-summary">
            <SpaceImg space={space} small iconSize={33} />
            <div>
              <span>{space.s} {space.g} · {space.kind.c3}</span>
              <strong>{space.n}</strong>
              <span>{space.price || ("유형별 예상 요금 · " + space.kind.price)}</span>
            </div>
          </div>
          {!verified && <p className="pv-request-notice">호스트 인증 전인 공간입니다. 요청서를 만든 뒤 내용을 복사해 공식 채널로 직접 문의해 주세요.</p>}
          <fieldset className="pv-request-dates">
            <legend>이용 일정</legend>
            <Field label="이용 날짜" required error={err.date}><input aria-label="이용 날짜" type="date" aria-invalid={!!err.date} min={minDate} className={`pv-input ${err.date ? "err" : ""}`} value={f.date} onChange={set("date")} /></Field>
            <Field label="시작 시간" required>
              <select className="pv-select" aria-label="시작 시간" value={f.start} onChange={set("start")}>{HOURS.map((h) => <option key={h}>{h}</option>)}</select>
            </Field>
            <Field label="이용 시간" required>
              <select className="pv-select" aria-label="이용 시간" value={f.hours} onChange={set("hours")}>{[1, 2, 3, 4, 5, 6, 8, 10, 12].map((h) => <option key={h} value={h}>{h}시간</option>)}</select>
            </Field>
            <Field label="인원" required><input aria-label="인원" type="number" min={1} max={100} className="pv-input" value={f.people} onChange={set("people")} /></Field>
            <Field label="이용 목적" full>
              <select className="pv-select" aria-label="이용 목적" value={f.purpose} onChange={set("purpose")}>
                {space.kind.tags.map((t) => <option key={t}>{t}</option>)}
                <option>기타</option>
              </select>
            </Field>
          </fieldset>
          <fieldset className="pv-request-contact">
            <legend>예약자 정보</legend>
            <Field label="이름" required error={err.name}><input className={`pv-input ${err.name ? "err" : ""}`} aria-label="이름" aria-invalid={!!err.name} autoComplete="name" placeholder="예약자 이름" value={f.name} onChange={set("name")} /></Field>
            <Field label="연락처" required error={err.phone}><input className={`pv-input ${err.phone ? "err" : ""}`} aria-label="연락처" aria-invalid={!!err.phone} autoComplete="tel" placeholder="010-0000-0000" value={f.phone} onChange={(e) => setF({ ...f, phone: fmtPhone(e.target.value) })} inputMode="tel" /></Field>
            <Field label="요청사항" full><textarea className="pv-textarea" rows={2} aria-label="요청사항" placeholder="주차나 음식 반입 등 궁금한 내용을 적어주세요." value={f.memo} onChange={set("memo")} /></Field>
          </fieldset>
          <label className="flex items-start gap-2.5" style={{ cursor: "pointer", marginTop: 14, fontSize: 13, color: C.sub, lineHeight: 1.5 }}>
            <input type="checkbox" aria-invalid={!!err.agree} checked={f.agree} onChange={set("agree")} style={{ width: 17, height: 17, accentColor: C.violet, marginTop: 2 }} />
            <span>예약 요청 전달을 위해 이름·연락처·이용 정보를 해당 공간 호스트에게 제공하는 데 동의합니다. {err.agree && <span style={{ color: C.coral, fontWeight: 570 }}>{err.agree}</span>}</span>
          </label>
          {err.form && <div role="alert" style={{ fontSize: 13.5, color: C.coral, fontWeight: 570, marginTop: 12 }}>{err.form}</div>}
          <button className="pv-btn pv-primary w-full" disabled={busy} style={{ padding: 14, borderRadius: 8, fontSize: 15, marginTop: 14 }} onClick={submit}>
            <CalendarDays size={16} /> {busy ? "전송 중…" : "예약 요청 보내기"}
          </button>
          <div style={{ fontSize: 12, color: C.sub, marginTop: 8, textAlign: "center" }}>{verified ? "일정은 호스트 확인 후 확정됩니다." : "요청서를 만든 다음 공간에 직접 문의해 예약을 확정하세요."}</div>
        </div>
      )}
    </Modal>
  );
}
