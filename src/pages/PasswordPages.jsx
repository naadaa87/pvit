import React, { useState } from "react";
import { KeyRound, MailCheck } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { useSEO } from "../lib/seo.jsx";
import { memberApi } from "../lib/member.js";
import { Container } from "../components/ui.jsx";
import { F } from "../components/host-ui.jsx";

const Box = ({ icon: I, title, children }) => (
  <Container className="pv-member-frame pv-member-recover">
    <div className="pv-member-visual" aria-hidden="true">
      <img src="/pvit/hero2.webp" alt="" />
    </div>
    <div className="pv-member-form">
      <div className="pv-member-intro">
        <I size={26} color={C.violet} strokeWidth={1.6} />
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  </Container>
);
const p = { fontSize: 15, color: C.sub, lineHeight: 1.7, margin: "0 0 24px" };

/* 비밀번호 찾기 */
export function ForgotPage() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useSEO({ title: "비밀번호 찾기", description: "프빗 비밀번호 찾기", path: "/forgot", noindex: true });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await memberApi.forgot(email.trim());
    setBusy(false);
    r.ok ? setDone(r) : setErr(r.error);
  };
  if (done) return (
    <Box icon={MailCheck} title={done.mail ? "메일을 확인해 주세요" : "요청을 접수했어요"}>
      <p style={p}>{done.mail ? <><b style={{ color: C.ink }}>{email}</b>로 가입한 계정이 있다면 비밀번호를 새로 정하는 링크가 도착해요. 1시간 안에 눌러주세요. 메일이 없으면 스팸함도 봐주세요.</> : <><b style={{ color: C.ink }}>{email}</b>로 가입한 계정이 있다면, 담당자가 확인하고 비밀번호를 새로 정하는 링크를 보내드릴게요.</>}</p>
      <Link to="/login" className="pv-btn pv-ghost w-full" style={{ padding: 13, borderRadius: 8 }}>로그인으로 돌아가기</Link>
    </Box>
  );
  return (
    <Box icon={KeyRound} title="비밀번호를 잊으셨나요?">
      <p style={p}>가입한 이메일을 적어주세요. 비밀번호를 새로 정하는 방법을 알려드릴게요.</p>
      <form onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <F id="fg" label="이메일" error={err}><input id="fg" className="pv-input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></F>
        <button className="pv-btn pv-primary" disabled={busy || !email} style={{ padding: 14, borderRadius: 8, fontSize: 15 }}>{busy ? "보내는 중…" : "링크 받기"}</button>
      </form>
    </Box>
  );
}

/* 새 비밀번호 정하기 */
export function ResetPage() {
  const { query, navigate } = useRoute();
  const { notify } = useApp();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useSEO({ title: "새 비밀번호 정하기", description: "프빗 비밀번호 재설정", path: "/reset", noindex: true });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await memberApi.reset(query.token || "", pw);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    notify("비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.");
    navigate("/login", { replace: true });
  };
  return (
    <Box icon={KeyRound} title="새 비밀번호 정하기">
      <form onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <F id="np" label="새 비밀번호" error={err} hint="영문과 숫자를 섞어 8자 이상"><input id="np" className="pv-input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></F>
        <button className="pv-btn pv-primary" disabled={busy || !pw} style={{ padding: 14, borderRadius: 8, fontSize: 15 }}>{busy ? "바꾸는 중…" : "비밀번호 바꾸기"}</button>
      </form>
      <div style={{ textAlign: "center", marginTop: 14, fontSize: 13.5 }}><Link to="/forgot" className="pv-link">링크 다시 받기</Link></div>
    </Box>
  );
}
