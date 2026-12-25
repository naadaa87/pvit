import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { memberApi } from "../lib/member.js";
import { track } from "../lib/track.js";
import { F } from "./host-ui.jsx";

/* 호스트용 가입·로그인 — 이메일과 비밀번호만 받는다. 가입하면 화면 이동 없이 바로 다음으로 넘어간다 */
export function HostAuth({ first = "signup", onDone }) {
  const { setMember, notify } = useApp();
  const [mode, setMode] = useState(first);
  const [f, setF] = useState({ email: "", password: "", agree: false });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const isNew = mode === "signup";

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!/^\S+@\S+\.\S{2,}$/.test(f.email.trim())) v.email = "이메일 형식을 확인해 주세요";
    if (isNew && (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/[0-9]/.test(f.password))) v.password = "영문과 숫자를 섞어 8자 이상으로 만들어 주세요";
    if (!isNew && !f.password) v.password = "비밀번호를 입력해 주세요";
    if (isNew && !f.agree) v.agree = "동의가 필요해요";
    setErr(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    const r = isNew
      ? await memberApi.signup({ email: f.email.trim(), password: f.password, nickname: `호스트${String(Math.floor(Math.random() * 9000) + 1000)}`, agree: true, marketing: false, src: "host" })
      : await memberApi.login({ email: f.email.trim(), password: f.password });
    setBusy(false);
    if (!r.ok) {
      if (r.status === 409) { setMode("login"); setErr({ form: "이미 가입된 이메일이에요. 비밀번호를 입력해 로그인해 주세요." }); setF({ ...f, password: "" }); return; }
      return setErr(r.field ? { [r.field]: r.error } : { form: r.error });
    }
    if (isNew) track("signup");
    setMember(r.member);
    notify(isNew ? "가입됐어요. 이제 공간을 등록해 볼까요?" : "로그인했어요");
    onDone?.(r.member);
  };

  return (
    <div>
      <div role="tablist" className="grid grid-cols-2" style={{ background: C.bg, borderRadius: 13, padding: 4, marginBottom: 18 }}>
        {[["signup", "처음이에요"], ["login", "이미 회원이에요"]].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => { setMode(id); setErr({}); }} style={{ border: "none", cursor: "pointer", borderRadius: 10, padding: "11px 8px", fontSize: 14, fontWeight: 800, background: mode === id ? "#fff" : "transparent", color: mode === id ? C.violet : C.sub, boxShadow: mode === id ? "0 2px 8px rgba(16,22,43,.08)" : "none" }}>{label}</button>
        ))}
      </div>
      <form onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <F id="h-email" label="이메일" error={err.email} hint={isNew ? "로그인할 때 쓰고, 등록 안내와 예약 요청 알림을 받는 주소예요" : ""}>
          <input id="h-email" className={`pv-input ${err.email ? "err" : ""}`} type="email" inputMode="email" autoComplete="email" placeholder="host@example.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </F>
        <F id="h-pw" label="비밀번호" error={err.password} hint={isNew ? "영문과 숫자를 섞어 8자 이상" : ""}>
          <input id="h-pw" className={`pv-input ${err.password ? "err" : ""}`} type="password" autoComplete={isNew ? "new-password" : "current-password"} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </F>
        {isNew && (
          <div>
            <label className="flex items-start gap-2.5" style={{ cursor: "pointer", fontSize: 14, color: C.text, lineHeight: 1.55 }}>
              <input type="checkbox" checked={f.agree} onChange={(e) => setF({ ...f, agree: e.target.checked })} style={{ width: 20, height: 20, accentColor: C.violet, marginTop: 1, flexShrink: 0 }} />
              <span><a href="/terms" target="_blank" rel="noreferrer" className="pv-link">이용약관</a>과 <a href="/privacy" target="_blank" rel="noreferrer" className="pv-link">개인정보 수집·이용</a>에 동의합니다</span>
            </label>
            {err.agree && <div role="alert" style={{ fontSize: 13, color: C.coral, fontWeight: 700, marginTop: 6 }}>{err.agree}</div>}
          </div>
        )}
        {err.form && <div role="alert" style={{ fontSize: 13.5, color: C.coral, fontWeight: 700 }}>{err.form}</div>}
        <button className="pv-btn pv-primary" disabled={busy} style={{ padding: 15, borderRadius: 13, fontSize: 15.5 }}>{busy ? "잠시만요…" : isNew ? "가입하고 시작하기" : "로그인"} <ArrowRight size={16} /></button>
        {!isNew && <div style={{ textAlign: "center", fontSize: 13.5 }}><Link to="/forgot" className="pv-link">비밀번호를 잊었어요</Link></div>}
      </form>
    </div>
  );
}
