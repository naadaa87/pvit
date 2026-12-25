import React, { useState, useEffect, useRef, useCallback } from "react";
import { ArrowRight, ArrowLeft, CheckCircle2, Check, Cloud, CloudOff, Loader2, Sparkles, ChevronDown, ChevronUp, Info, Pencil, Phone, Clock, Camera, Wallet, MessageSquareWarning } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { CAT1 } from "../lib/data.js";
import { useSEO, ld } from "../lib/seo.jsx";
import { Container } from "../components/ui.jsx";
import { F, Pick, AddressInput, PhotoPicker, SpaceBadge, ExposureLinks } from "../components/host-ui.jsx";
import { HostAuth } from "../components/HostAuth.jsx";
import { hostApi, photoUrl } from "../lib/host.js";
import { track } from "../lib/track.js";
import {
  EMPTY, FORMS, PRIVACY_POINTS, PRICE_UNITS, AMENITIES, CANCEL_POLICIES, checkStep, firstProblem, draftIntro,
  fmtPhone, wonText, priceText, capText, hoursText, cancelText, amenLabels, instaUrl, cleanUrl, CHANNELS, channelsOf, MIN_PHOTOS, GOOD_PHOTOS,
} from "../lib/host-model.js";

const STEPS = ["기본 정보", "소개·요금", "사진·문의", "확인·등록"];
const TIMES = Array.from({ length: 49 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const box = { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 22, padding: "clamp(18px, 4vw, 30px)" };
const comma = (v) => { const n = String(v ?? "").replace(/[^0-9]/g, "").slice(0, 9); return n ? Number(n).toLocaleString("ko-KR") : ""; };

export function HostApplyPage() {
  const { data, member, memberReady, setMember, notify } = useApp();
  const { query, navigate } = useRoute();
  const [boot, setBoot] = useState("wait"); // wait | auth | ready | error
  const [bootErr, setBootErr] = useState("");
  const [space, setSpace] = useState(null);
  const [resumed, setResumed] = useState(false);
  const [gen, setGen] = useState(0); // 불러올 때마다 작성 화면을 새로 연다
  const made = useRef(null); // 방금 이 화면에서 만들어진 신청서 번호

  useSEO({
    title: "공간 등록 — 프빗 호스트 입점",
    description: "프라이빗 공간을 무료로 등록하세요. 기본 정보, 요금, 사진만 넣으면 등록이 끝나고 바로 노출됩니다. 심사를 기다릴 필요가 없습니다.",
    path: "/host/apply",
    noindex: true,
    jsonLd: [ld.breadcrumb([{ name: "홈", path: "/" }, { name: "호스트 입점", path: "/host" }, { name: "공간 등록", path: "/host/apply" }])],
  });

  const start = useCallback(async () => {
    setBoot("wait"); setGen((g) => g + 1);
    const r = await hostApi.me();
    if (!r.ok) {
      if (r.code === "login") return setBoot("auth");
      setBootErr(r.error); return setBoot("error");
    }
    const list = r.spaces;
    if (query.id) {
      const s = list.find((x) => x.id === query.id);
      if (!s) { notify("공간을 찾지 못했어요"); navigate("/host/center", { replace: true }); return; }
      setSpace(s); return setBoot("ready");
    }
    if (query.claim) {
      const s = list.find((x) => x.claim === query.claim);
      if (s && s.status !== "rejected") { setSpace(s); setResumed(s.status === "draft"); return setBoot("ready"); }
      const base = data.byId[query.claim];
      const d = { ...EMPTY };
      // 이미 올라와 있는 내용을 채워서 시작한다 (seed = 신청서에 맞춰 미리 정리해 둔 값)
      if (base) {
        const cap = String(base.cap || ""), num = (re) => Number((cap.match(re) || [])[1]?.replace(/,/g, "")) || 0;
        Object.assign(d, { name: base.n, c1: base.kind.c1, c3: base.kind.c3, form: base.pg === "S" || base.pg === "A" ? base.pg : "", ...(base.a ? { addr: base.a, sido: base.s, sigungu: base.g === "확인중" ? "" : base.g } : {}), tel: base.tel || "",
          intro: base.intro || "", naver: base.naverUrl || "", reserve: base.reserve || "", home: base.home || "", insta: base.insta || "", kakao: base.kakao || "",
          ...(num(/최대 ([\d,]+)명/) ? { max: num(/최대 ([\d,]+)명/), base: num(/기준 ([\d,]+)명/) || 1 } : {}), ...(base.seed || {}) });
      }
      setSpace({ id: null, claim: query.claim, status: "draft", data: d, photos: [] }); return setBoot("ready");
    }
    const draft = !query.new && list.find((x) => x.status === "fix" || x.status === "draft");
    if (draft) { setSpace(draft); setResumed(draft.status === "draft"); } else {
      // 두 번째 지점부터는 담당자·연락처를 다시 적지 않게 채워 둔다
      const prev = list[0]?.data;
      setSpace({ id: null, status: "draft", photos: [], data: { ...EMPTY, ...(prev ? { manager: prev.manager, phone: prev.phone, bizNo: prev.bizNo, cancel: prev.cancel, cancelCustom: prev.cancelCustom, tel: prev.tel } : {}) } });
      setResumed(false);
    }
    setBoot("ready");
  }, [query.id, query.claim, query.new, data.byId]);

  const key = `${member?.id || 0}|${query.id || ""}|${query.claim || ""}|${query.new || ""}`;
  const last = useRef("");
  useEffect(() => {
    if (!memberReady) return;
    if (last.current === key) return;
    // 새로 만들어진 신청서의 번호가 주소에 붙은 것뿐이면 다시 불러오지 않는다
    last.current = key;
    if (query.id && query.id === made.current) return;
    start();
  }, [memberReady, key]);

  if (boot === "wait") return <Container className="py-20"><div style={{ textAlign: "center", color: C.sub }}><Loader2 size={22} className="pv-spin" style={{ margin: "0 auto 10px" }} /> 불러오는 중…</div></Container>;
  if (boot === "error") return (
    <Container className="py-16"><div style={{ ...box, maxWidth: 480, margin: "0 auto", textAlign: "center" }}>
      <CloudOff size={30} color={C.sub} style={{ margin: "0 auto 10px" }} />
      <h1 style={{ fontSize: 19, fontWeight: 900, color: C.ink, margin: 0 }}>지금은 신청서를 열 수 없어요</h1>
      <p style={{ fontSize: 14, color: C.sub, lineHeight: 1.6 }}>{bootErr}</p>
      <button className="pv-btn pv-primary" style={{ padding: "12px 22px", borderRadius: 12 }} onClick={start}>다시 시도</button>
    </div></Container>
  );
  if (boot === "auth") return <AuthScreen />;
  return <Editor key={gen} init={space} resumed={resumed} setMember={setMember} onMade={(id) => { made.current = id; }} />;
}

/* ---------- 시작 화면 (가입·로그인) ---------- */
function AuthScreen() {
  return (
    <Container className="py-10">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start" style={{ maxWidth: 940, margin: "0 auto" }}>
        <div>
          <h1 style={{ fontSize: "clamp(25px, 5vw, 34px)", fontWeight: 900, color: C.ink, letterSpacing: "-0.03em", lineHeight: 1.28, margin: 0 }}>공간 등록,<br />5분이면 충분해요</h1>
          <p style={{ fontSize: 15, color: C.sub, lineHeight: 1.7, margin: "12px 0 18px" }}>등록과 기본 노출은 무료입니다. 쓰다가 멈춰도 자동으로 저장돼서, 다른 기기에서도 이어서 쓸 수 있어요.</p>
          <div className="hidden lg:block">
            <div style={{ fontWeight: 900, fontSize: 14, color: C.ink, marginBottom: 8 }}>미리 준비하면 빨라요</div>
            {[[Camera, "공간 사진", "휴대폰 사진도 괜찮아요. 5장 정도를 권해요"], [Wallet, "평일·주말 요금", "시간당, 1회, 1인, 1박 중 편한 기준으로"], [Phone, "담당자 연락처", "확인 안내용이라 고객에게 공개되지 않아요"]].map(([I, t, d]) => (
              <div key={t} className="flex items-start gap-3" style={{ padding: "11px 0", borderTop: `1px solid ${C.line}` }}>
                <I size={18} color={C.violet} style={{ flexShrink: 0, marginTop: 2 }} />
                <div><div style={{ fontWeight: 800, fontSize: 14.5, color: C.ink }}>{t}</div><div style={{ fontSize: 13, color: C.sub, marginTop: 1 }}>{d}</div></div>
              </div>
            ))}
          </div>
        </div>
        <div style={box}><HostAuth /></div>
      </div>
    </Container>
  );
}

/* ---------- 작성 화면 ---------- */
function Editor({ init, resumed, setMember, onMade }) {
  const { data, notify } = useApp();
  const { navigate } = useRoute();
  const [d, setD] = useState({ ...EMPTY, ...init.data });
  const [photos, setPhotos] = useState(init.photos || []);
  const [step, setStep] = useState(() => (init.status === "draft" && init.id ? Math.min(firstProblem({ ...EMPTY, ...init.data }, (init.photos || []).length)?.step ?? 3, 3) : 0));
  const [err, setErr] = useState({});
  const [state, setState] = useState("idle"); // idle | saving | saved | error
  const [saveErr, setSaveErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState(false);
  const id = useRef(init.id);
  const creating = useRef(null);
  const dirty = useRef(false);
  const latest = useRef(d);
  latest.current = d;
  const auto = init.status === "draft" || init.status === "fix"; // 자동 저장은 신청 전까지만. 노출 중인 공간은 '저장'을 눌러야 바뀐다
  const steps = auto ? STEPS : STEPS.slice(0, 3);

  const up = (patch) => { dirty.current = true; setD((p) => ({ ...p, ...patch })); setErr((e) => { const n = { ...e }; Object.keys(patch).forEach((k) => delete n[k]); return n; }); };
  const set = (k) => (e) => up({ [k]: e.target.value });

  const save = useCallback(async () => {
    const body = latest.current;
    setState("saving");
    dirty.current = false;
    let r;
    if (id.current) r = await hostApi.save(id.current, body);
    else {
      // 동시에 두 번 만들어지지 않게 하나의 요청을 같이 기다린다
      if (!creating.current) creating.current = hostApi.save(null, body, init.claim).then((x) => { if (x.ok) id.current = x.space.id; creating.current = null; return x; });
      r = await creating.current;
      if (r.ok) {
        onMade(r.space.id);
        navigate({ path: "/host/apply", query: { id: r.space.id } }, { replace: true, keepScroll: true });
        setMember((m) => (m ? { ...m, host: true } : m));
      }
    }
    if (!r.ok) { dirty.current = true; setState("error"); setSaveErr(r.error); return r; }
    setState(dirty.current ? "idle" : "saved");
    return r;
  }, []);

  useEffect(() => {
    if (!auto || !dirty.current || done) return;
    const t = setTimeout(save, 900);
    return () => clearTimeout(t);
  }, [d, auto, done]);
  useEffect(() => {
    const warn = (e) => { if (dirty.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const ensureId = async () => {
    if (id.current) return id.current;
    const r = await save();
    if (!r.ok) notify(r.error);
    return id.current;
  };

  const showErr = (e) => {
    setErr(e);
    const k = Object.keys(e)[0];
    setTimeout(() => document.getElementById("f-" + k)?.scrollIntoView({ behavior: "smooth", block: "center" }), 30);
  };
  const goto = (s) => { setErr({}); setStep(s); window.scrollTo({ top: 0, behavior: "instant" }); };
  const next = async () => {
    const e = checkStep(step, d, photos.length);
    if (Object.keys(e).length) return showErr(e);
    if (dirty.current || !id.current) { setBusy(true); const r = await save(); setBusy(false); if (!r.ok) return notify(r.error); }
    goto(step + 1);
  };
  const saveEdit = async () => {
    const p = firstProblem(d, photos.length);
    if (p) { if (p.step !== step) setStep(p.step); return showErr(p.errors); }
    setBusy(true);
    const r = await save();
    setBusy(false);
    if (!r.ok) return notify(r.error);
    notify(init.status === "live" ? "저장했어요. 사이트에 1분 안에 반영돼요" : "저장했어요");
    navigate("/host/center?tab=spaces");
  };
  const submit = async () => {
    const p = firstProblem(d, photos.length);
    if (p) { setStep(p.step); return showErr(p.errors); }
    if (!agree) return showErr({ agree: "동의해 주셔야 신청할 수 있어요" });
    setBusy(true);
    if (dirty.current) { const s = await save(); if (!s.ok) { setBusy(false); return notify(s.error); } }
    const r = await hostApi.submit(id.current);
    setBusy(false);
    if (!r.ok) { if (r.step !== undefined) { setStep(r.step); return showErr({ [r.field]: r.error }); } return notify(r.error); }
    track("host_apply");
    setDone(r);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  if (done) return <Done d={d} res={done} again={init.status === "fix"} notify={notify} />;

  const kinds = data.kinds.filter((k) => k.c1 === d.c1).map((k) => k.c3);
  const custom = !!d.c1 && d.c3 !== "" && !kinds.includes(d.c3);
  const props = { d, up, set, err, kinds, custom };

  return (
    <Container className="py-6">
      <div style={{ maxWidth: 720, margin: "0 auto", paddingBottom: 90 }}>
        <div className="flex items-start justify-between gap-3" style={{ marginBottom: 14 }}>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: "clamp(21px, 4vw, 27px)", fontWeight: 900, color: C.ink, margin: 0, letterSpacing: "-0.02em" }}>{auto ? "공간 등록" : `${init.data.name} 수정`}</h1>
            {!auto && <div style={{ marginTop: 6 }}><SpaceBadge s={init.status} /></div>}
          </div>
          <SaveState state={auto ? state : "off"} error={saveErr} retry={save} />
        </div>

        {init.status === "fix" && init.note && (
          <div style={{ background: "#FFF4F6", border: "1px solid rgba(255,77,109,.35)", borderRadius: 16, padding: "14px 16px", marginBottom: 14, display: "flex", gap: 10 }}>
            <MessageSquareWarning size={18} color={C.coral} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 14, color: C.text, lineHeight: 1.6 }}><b>이 부분만 보완해 주세요</b><div style={{ whiteSpace: "pre-wrap", marginTop: 3 }}>{init.note}</div></div>
          </div>
        )}
        {resumed && (
          <div className="flex items-center justify-between gap-3 flex-wrap" style={{ background: C.violetSoft, borderRadius: 14, padding: "11px 14px", marginBottom: 14, fontSize: 13.5, color: C.violet }}>
            <span><b>{init.data.name || "작성하던 신청서"}</b> 이어서 쓰는 중이에요</span>
            <button className="pv-link" style={{ fontSize: 13 }} onClick={() => navigate("/host/apply?new=1")}>새 공간 등록하기</button>
          </div>
        )}
        {!auto && init.status === "live" && <div style={{ background: C.violetSoft, borderRadius: 14, padding: "11px 14px", marginBottom: 14, fontSize: 13.5, color: C.violet, lineHeight: 1.55 }}>고친 내용은 저장하면 1분 안에 사이트에 반영돼요.</div>}

        <ol className="grid" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)`, gap: 6, listStyle: "none", padding: 0, margin: "0 0 14px" }}>
          {steps.map((s, i) => {
            const can = !auto || i < step;
            return (
              <li key={s}>
                <button type="button" disabled={!can && i !== step} onClick={() => can && goto(i)} aria-current={i === step ? "step" : undefined} style={{ width: "100%", background: "none", border: "none", padding: 0, textAlign: "left", cursor: can ? "pointer" : "default" }}>
                  <span style={{ display: "block", height: 5, borderRadius: 9, background: i <= step || !auto ? (i === step ? C.violet : "#B9AEFF") : C.line }} />
                  <span style={{ display: "block", fontSize: 12.5, fontWeight: i === step ? 900 : 700, color: i === step ? C.violet : C.sub, marginTop: 6 }}>{s}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div style={box}>
          {step === 0 && <StepBasic {...props} />}
          {step === 1 && <StepDetail {...props} />}
          {step === 2 && <StepPhotos {...props} photos={photos} setPhotos={(p) => { setPhotos(p); setErr((e) => { const { photos: _, ...n } = e; return n; }); }} ensureId={ensureId} notify={notify} />}
          {step === 3 && <StepReview d={d} photos={photos} goto={goto} agree={agree} setAgree={(v) => { setAgree(v); setErr({}); }} err={err} />}
        </div>
      </div>

      {/* 아래에 고정된 이동 버튼 */}
      <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 90, background: "rgba(255,255,255,.94)", backdropFilter: "blur(10px)", borderTop: `1px solid ${C.line}`, paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="flex gap-2" style={{ maxWidth: 720, margin: "0 auto", padding: "10px 16px" }}>
          {auto ? (
            <>
              {step > 0 && <button className="pv-btn pv-ghost" style={{ padding: "14px 18px", borderRadius: 13, fontSize: 15 }} onClick={() => goto(step - 1)}><ArrowLeft size={16} /> 이전</button>}
              {step < 3
                ? <button className="pv-btn pv-primary" disabled={busy} style={{ flex: 1, padding: 14, borderRadius: 13, fontSize: 15.5 }} onClick={next}>{busy ? "저장 중…" : "다음"} <ArrowRight size={16} /></button>
                : <button className="pv-btn pv-primary" disabled={busy} style={{ flex: 1, padding: 14, borderRadius: 13, fontSize: 15.5 }} onClick={submit}>{busy ? "등록하는 중…" : init.claim ? (init.status === "fix" ? "보완 완료하고 다시 보내기" : "확인 요청 보내기") : "등록하고 바로 노출하기"} <ArrowRight size={16} /></button>}
            </>
          ) : (
            <>
              <button className="pv-btn pv-ghost" style={{ padding: "14px 18px", borderRadius: 13, fontSize: 15 }} onClick={() => navigate("/host/center?tab=spaces")}>돌아가기</button>
              <button className="pv-btn pv-primary" disabled={busy} style={{ flex: 1, padding: 14, borderRadius: 13, fontSize: 15.5 }} onClick={saveEdit}>{busy ? "저장 중…" : "변경 내용 저장"}</button>
            </>
          )}
        </div>
      </div>
    </Container>
  );
}

function SaveState({ state, error, retry }) {
  if (state === "off" || state === "idle") return null;
  const s = { fontSize: 12.5, fontWeight: 700, flexShrink: 0, marginTop: 6 };
  if (state === "saving") return <span className="flex items-center gap-1" style={{ ...s, color: C.sub }}><Loader2 size={13} className="pv-spin" /> 저장 중</span>;
  if (state === "saved") return <span className="flex items-center gap-1" style={{ ...s, color: "#0E9A5A" }}><Cloud size={14} /> 자동 저장됨</span>;
  return <button onClick={retry} className="flex items-center gap-1" style={{ ...s, color: C.coral, background: "none", border: "none", cursor: "pointer" }} title={error}><CloudOff size={14} /> 저장 안 됨 · 다시 시도</button>;
}

const Title = ({ children, sub }) => (
  <div style={{ marginBottom: 18 }}>
    <h2 style={{ fontSize: 19.5, fontWeight: 900, color: C.ink, margin: 0, letterSpacing: "-0.01em" }}>{children}</h2>
    {sub && <p style={{ fontSize: 14, color: C.sub, margin: "6px 0 0", lineHeight: 1.6 }}>{sub}</p>}
  </div>
);
const Gap = ({ n = 24 }) => <div style={{ height: n }} />;

function More({ title, sub, filled, children }) {
  const [open, setOpen] = useState(filled);
  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 16, marginTop: 24, overflow: "hidden" }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="w-full flex items-center justify-between gap-3" style={{ background: C.bg, border: "none", cursor: "pointer", padding: "14px 16px", textAlign: "left" }}>
        <span><span style={{ fontWeight: 900, fontSize: 14.5, color: C.ink }}>{title}</span> <span style={{ fontSize: 12.5, color: C.sub, fontWeight: 600 }}>선택</span><span style={{ display: "block", fontSize: 12.5, color: C.sub, marginTop: 2 }}>{sub}</span></span>
        {open ? <ChevronUp size={18} color={C.sub} /> : <ChevronDown size={18} color={C.sub} />}
      </button>
      {open && <div style={{ padding: 16 }}>{children}</div>}
    </div>
  );
}

/* ---------- 1. 기본 정보 ---------- */
function StepBasic({ d, up, set, err, kinds, custom }) {
  const [other, setOther] = useState(custom);
  return (
    <>
      <Title sub="어떤 공간인지, 어디에 있는지 알려주세요.">어떤 공간인가요?</Title>
      <F id="name" label="공간 이름" required error={err.name}>
        <input id="name" className={`pv-input ${err.name ? "err" : ""}`} maxLength={60} placeholder="예: 스튜디오 온 홍대점" value={d.name} onChange={set("name")} />
      </F>
      <Gap />
      <F id="c1" label="공간 종류" required error={err.c1}>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {Object.entries(CAT1).map(([name, m]) => <Pick key={name} compact icon={m.Icon} color={m.color} title={name} on={d.c1 === name} onClick={() => { setOther(false); up({ c1: name, c3: d.c1 === name ? d.c3 : "" }); }} />)}
        </div>
      </F>
      {d.c1 && (
        <>
          <Gap n={16} />
          <F id="c3" label="세부 종류" required error={err.c3}>
            <div className="flex flex-wrap gap-2">
              {kinds.map((k) => <button key={k} type="button" className={`pv-chip ${d.c3 === k ? "on" : ""}`} style={{ padding: "10px 15px" }} aria-pressed={d.c3 === k} onClick={() => { setOther(false); up({ c3: k }); }}>{k}</button>)}
              <button type="button" className={`pv-chip ${other ? "on" : ""}`} style={{ padding: "10px 15px" }} aria-pressed={other} onClick={() => { setOther(true); up({ c3: "" }); }}>직접 입력</button>
            </div>
            {other && <input className={`pv-input ${err.c3 ? "err" : ""}`} aria-label="세부 종류 직접 입력" maxLength={20} style={{ marginTop: 10 }} placeholder="예: 촬영 스튜디오, 룸카페, 독채 숙소" value={d.c3} onChange={set("c3")} autoFocus />}
          </F>
        </>
      )}
      <Gap />
      <F id="form" label="손님은 어떻게 쓰나요?" required error={err.form}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {FORMS.map((x) => <Pick key={x.id} title={x.name} desc={x.desc} on={d.form === x.id} onClick={() => up({ form: x.id })} />)}
        </div>
      </F>
      <Gap n={14} />
      <F id="privacyOk" error={err.privacyOk}>
        <button type="button" role="checkbox" aria-checked={d.privacyOk} onClick={() => up({ privacyOk: !d.privacyOk })} style={{ width: "100%", textAlign: "left", cursor: "pointer", borderRadius: 16, padding: "15px 16px", background: d.privacyOk ? C.violetSoft : "#fff", border: `1.5px solid ${err.privacyOk ? C.coral : d.privacyOk ? C.violet : C.line}` }}>
          <span className="flex items-center gap-2.5" style={{ fontWeight: 900, fontSize: 14.5, color: C.ink }}>
            <span style={{ width: 24, height: 24, borderRadius: 8, border: `2px solid ${d.privacyOk ? C.violet : "#C9CEDD"}`, background: d.privacyOk ? C.violet : "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}>{d.privacyOk && <Check size={15} color="#fff" strokeWidth={3} />}</span>
            네 가지 모두 해당해요 <span style={{ color: C.coral }}>*</span>
          </span>
          <span style={{ display: "block", margin: "9px 0 0 34px", fontSize: 13.5, color: C.sub, lineHeight: 1.75 }}>{PRIVACY_POINTS.map((p) => <span key={p} style={{ display: "block" }}>· {p}</span>)}</span>
        </button>
      </F>
      <Gap />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <F id="addr" label="주소" required error={err.addr} full>
          <AddressInput value={d.addr} error={err.addr} onPick={(a) => up({ addr: a.addr, sido: a.sido, sigungu: a.sigungu, ...(a.building && !d.addrDetail ? { addrDetail: a.building } : {}) })} />
        </F>
        <F id="addrDetail" label="상세 주소" opt full><input id="addrDetail" className="pv-input" maxLength={100} placeholder="건물명, 층, 호수" value={d.addrDetail} onChange={set("addrDetail")} /></F>
        <F id="manager" label="담당자 이름" required error={err.manager}><input id="manager" className={`pv-input ${err.manager ? "err" : ""}`} autoComplete="name" maxLength={30} value={d.manager} onChange={set("manager")} /></F>
        <F id="phone" label="담당자 휴대폰" required error={err.phone} hint="확인 안내용이에요. 고객에게 공개되지 않아요."><input id="phone" className={`pv-input ${err.phone ? "err" : ""}`} inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" value={d.phone} onChange={(e) => up({ phone: fmtPhone(e.target.value) })} /></F>
      </div>
    </>
  );
}

/* ---------- 2. 소개·요금 ---------- */
function StepDetail({ d, up, set, err }) {
  const unit = PRICE_UNITS.find((u) => u.id === d.unit) || PRICE_UNITS[0];
  const money = (k, label, extra = {}) => (
    <F id={k} label={label} error={err[k]} hint={wonText(d[k]) ? `${extra.per || unit.unit} ${wonText(d[k])}` : extra.hint} {...(extra.required ? { required: true } : { opt: true })}>
      <div style={{ position: "relative" }}>
        <input id={k} className={`pv-input ${err[k] ? "err" : ""}`} inputMode="numeric" placeholder={extra.ph} value={comma(d[k])} onChange={(e) => up({ [k]: e.target.value.replace(/[^0-9]/g, "").slice(0, 9) })} style={{ paddingRight: 34 }} />
        <span style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", color: C.sub, fontSize: 14 }}>원</span>
      </div>
    </F>
  );
  const count = (k, label) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 12.5, color: C.sub, fontWeight: 700, marginBottom: 5 }}>{label}</div>
      <div className="flex items-center" style={{ border: `1.5px solid ${err.people ? C.coral : C.line}`, borderRadius: 12, overflow: "hidden" }}>
        <button type="button" aria-label={`${label} 줄이기`} style={{ width: 44, height: 46, flexShrink: 0, border: "none", background: C.bg, fontSize: 19, cursor: "pointer", color: C.ink }} onClick={() => up({ [k]: Math.max(1, (Number(d[k]) || 1) - 1), people: undefined })}>−</button>
        <input aria-label={label} inputMode="numeric" value={d[k]} onChange={(e) => up({ [k]: e.target.value.replace(/[^0-9]/g, "").slice(0, 4), people: undefined })} style={{ flex: 1, width: 0, minWidth: 0, padding: 0, textAlign: "center", border: "none", outline: "none", fontSize: 16, fontWeight: 800, color: C.ink, background: "#fff" }} />
        <button type="button" aria-label={`${label} 늘리기`} style={{ width: 44, height: 46, flexShrink: 0, border: "none", background: C.bg, fontSize: 19, cursor: "pointer", color: C.ink }} onClick={() => up({ [k]: (Number(d[k]) || 0) + 1, people: undefined })}>+</button>
      </div>
    </div>
  );
  return (
    <>
      <Title sub="손님이 가장 먼저 보는 정보예요. 나중에 언제든 고칠 수 있어요.">인원과 요금을 알려주세요</Title>
      <F id="people" label="이용 인원" required error={err.people} hint="추가 요금 없이 쓰는 인원이 기준 인원이에요">
        <div className="flex gap-3">{count("base", "기준 인원")}{count("max", "최대 인원")}</div>
      </F>
      <Gap />
      <F label="요금 기준" required>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PRICE_UNITS.map((u) => <Pick key={u.id} compact title={u.name} on={d.unit === u.id} onClick={() => up({ unit: u.id })} />)}
        </div>
      </F>
      <Gap n={14} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {money("weekday", "평일 요금", { required: true, ph: "30,000" })}
        {money("weekend", "주말·공휴일 요금", { ph: "40,000", hint: "비워두면 평일과 같게 표시돼요" })}
        {d.unit === "hour" && <F id="minHours" label="최소 이용 시간"><select id="minHours" className="pv-select" value={d.minHours} onChange={(e) => up({ minHours: Number(e.target.value) })}><option value={0}>제한 없음</option>{[1, 2, 3, 4, 5, 6].map((h) => <option key={h} value={h}>{h}시간부터</option>)}</select></F>}
      </div>
      <Gap />
      <F label="운영 시간">
        <button type="button" className={`pv-chip ${d.all24 ? "on" : ""}`} aria-pressed={d.all24} style={{ padding: "10px 15px", marginBottom: d.all24 ? 0 : 10 }} onClick={() => up({ all24: !d.all24 })}><Clock size={14} /> 24시간 운영</button>
        {!d.all24 && (
          <div className="flex items-center gap-2">
            <select className="pv-select" aria-label="여는 시간" value={d.open} onChange={set("open")}>{TIMES.slice(0, 48).map((t) => <option key={t}>{t}</option>)}</select>
            <span style={{ color: C.sub }}>~</span>
            <select className="pv-select" aria-label="닫는 시간" value={d.close} onChange={set("close")}>{TIMES.slice(1).map((t) => <option key={t} value={t}>{t <= d.open ? `다음 날 ${t}` : t}</option>)}</select>
          </div>
        )}
      </F>
      <Gap />
      <F label="시설·이용 조건" opt hint="해당하는 것을 모두 눌러주세요">
        <div className="flex flex-wrap gap-2">
          {AMENITIES.map(([k, label]) => { const on = d.amen.includes(k); return <button key={k} type="button" aria-pressed={on} className={`pv-chip ${on ? "on" : ""}`} style={{ padding: "10px 14px" }} onClick={() => up({ amen: on ? d.amen.filter((x) => x !== k) : [...d.amen, k] })}>{on && <Check size={13} strokeWidth={3} />} {label}</button>; })}
        </div>
        <input className="pv-input" aria-label="그 밖의 시설" maxLength={120} style={{ marginTop: 10 }} placeholder="더 있다면 쉼표로 적어주세요 (예: 무선 마이크 2개, 안마의자)" value={d.amenEtc} onChange={set("amenEtc")} />
      </F>
      <Gap />
      <F id="intro" label="공간 소개" required error={err.intro} hint={`${String(d.intro).trim().length}자 · 20자 이상`}>
        <div style={{ background: C.violetSoft, borderRadius: 13, padding: "10px 12px", marginBottom: 8 }} className="flex items-center justify-between gap-3 flex-wrap">
          <span style={{ fontSize: 13, color: C.violet, lineHeight: 1.5 }}>쓰기 어렵다면 입력한 내용으로 초안을 만들어 드려요</span>
          <button type="button" className="pv-btn" style={{ background: C.violet, color: "#fff", padding: "9px 14px", borderRadius: 10, fontSize: 13 }} onClick={() => { if (!d.intro.trim() || window.confirm("지금 적은 소개를 초안으로 바꿀까요?")) up({ intro: draftIntro(d) }); }}><Sparkles size={14} /> 초안 만들기</button>
        </div>
        <textarea id="intro" className={`pv-textarea ${err.intro ? "err" : ""}`} rows={6} maxLength={3000} placeholder="어떤 모임에 어울리는지, 무엇이 좋은지 손님에게 말하듯 적어주세요." value={d.intro} onChange={set("intro")} style={{ lineHeight: 1.7 }} />
      </F>
      <More title="더 자세히 적기" sub="면적, 추가 요금, 보증금, 주차, 오시는 길" filled={!!(d.area || d.extra || d.deposit || d.priceNote || d.parking || d.route)}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <F id="area" label="면적"><input id="area" className="pv-input" maxLength={20} placeholder="예: 25평" value={d.area} onChange={set("area")} /></F>
          {money("extra", "추가 인원 요금", { ph: "10,000", per: "1인당", hint: "기준 인원을 넘을 때 1인당" })}
          {money("deposit", "보증금", { ph: "50,000", per: "보증금" })}
          <F id="parking" label="주차"><input id="parking" className="pv-input" maxLength={200} placeholder="예: 건물 주차 2대 무료" value={d.parking} onChange={set("parking")} /></F>
          <F id="route" label="오시는 길" full><input id="route" className="pv-input" maxLength={300} placeholder="예: 홍대입구역 3번 출구에서 걸어서 5분" value={d.route} onChange={set("route")} /></F>
          <F id="priceNote" label="요금 안내" full hint="심야·연장·세트 상품처럼 따로 알릴 요금이 있으면 적어주세요"><textarea id="priceNote" className="pv-textarea" rows={2} maxLength={300} value={d.priceNote} onChange={set("priceNote")} /></F>
        </div>
      </More>
      <Gap />
      <F id="cancelCustom" label="취소·환불 규정" required error={err.cancelCustom}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {CANCEL_POLICIES.map((p) => <Pick key={p.id} compact title={p.name} desc={p.desc} on={d.cancel === p.id} onClick={() => up({ cancel: p.id })} />)}
        </div>
        {d.cancel === "custom" && <textarea className={`pv-textarea ${err.cancelCustom ? "err" : ""}`} aria-label="취소·환불 규정 직접 입력" rows={3} maxLength={500} style={{ marginTop: 10 }} value={d.cancelCustom} onChange={set("cancelCustom")} placeholder="예: 이용 5일 전까지 전액 환불, 이후 환불 불가" />}
      </F>
    </>
  );
}

/* ---------- 3. 사진·연락처 ---------- */
function StepPhotos({ d, up, set, err, photos, setPhotos, ensureId, notify }) {
  return (
    <>
      <Title sub={`${MIN_PHOTOS}장 이상 올려주세요. 전체가 보이는 사진을 대표로 두고, 화장실과 입구 사진까지 ${GOOD_PHOTOS}장쯤 있으면 문의가 줄고 예약이 늘어요.`}>사진을 올려주세요</Title>
      <PhotoPicker ensureId={ensureId} photos={photos} setPhotos={setPhotos} notify={notify} error={err.photos} />
      <Gap n={32} />
      <Title sub="쓰고 있는 연락처만 적으면 돼요. 적은 곳은 상세 페이지에 버튼으로 나와요.">손님이 연락할 곳</Title>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <F id="tel" label="공개 전화번호" opt error={err.tel} full>
          <div className="flex gap-2">
            <input id="tel" className={`pv-input ${err.tel ? "err" : ""}`} inputMode="tel" placeholder="상세 페이지에 표시할 번호" value={d.tel} onChange={(e) => up({ tel: fmtPhone(e.target.value) })} />
            {d.phone && d.tel !== d.phone && <button type="button" className="pv-btn pv-ghost" style={{ padding: "0 14px", borderRadius: 12, fontSize: 13, flexShrink: 0 }} onClick={() => up({ tel: d.phone })}>담당자 번호 쓰기</button>}
          </div>
        </F>
        <F id="naver" label="네이버지도" opt error={err.naver} hint="네이버지도 앱에서 우리 공간 → 공유 → 복사한 내용을 그대로 붙여넣으세요. 있으면 확인이 빨라요." full><input id="naver" className={`pv-input ${err.naver ? "err" : ""}`} placeholder="https://naver.me/…" value={d.naver} onChange={set("naver")} onBlur={() => { const u = cleanUrl(d.naver); if (u && u !== d.naver) up({ naver: u }); }} /></F>
        <F id="reserve" label="예약 페이지" opt error={err.reserve}><input id="reserve" className={`pv-input ${err.reserve ? "err" : ""}`} inputMode="url" placeholder="네이버예약 등" value={d.reserve} onChange={set("reserve")} onBlur={() => { const u = cleanUrl(d.reserve); if (u && u !== d.reserve) up({ reserve: u }); }} /></F>
        <F id="insta" label="인스타그램" opt error={err.insta}><input id="insta" className={`pv-input ${err.insta ? "err" : ""}`} placeholder="@아이디" autoCapitalize="none" value={d.insta} onChange={set("insta")} /></F>
        <F id="kakao" label="카카오톡 채널" opt error={err.kakao}><input id="kakao" className={`pv-input ${err.kakao ? "err" : ""}`} inputMode="url" placeholder="https://pf.kakao.com/…" value={d.kakao} onChange={set("kakao")} onBlur={() => { const u = cleanUrl(d.kakao); if (u && u !== d.kakao) up({ kakao: u }); }} /></F>
        <F id="home" label="홈페이지" opt error={err.home}><input id="home" className={`pv-input ${err.home ? "err" : ""}`} inputMode="url" placeholder="https://" value={d.home} onChange={set("home")} onBlur={() => { const u = cleanUrl(d.home); if (u && u !== d.home) up({ home: u }); }} /></F>
      </div>
      <Gap n={32} />
      <Title sub="문의를 어디로 받을지 정해주세요. 나중에 호스트 센터에서 언제든 바꿀 수 있어요.">문의는 이렇게 받을게요</Title>
      <Channels d={d} up={up} err={err} />
    </>
  );
}

/* 문의 받는 방법: 켜고 끄기 + 상세 페이지 맨 위에 둘 버튼 */
function Channels({ d, up, err }) {
  const avail = channelsOf(d);
  const main = avail.some((c) => c.id === d.main) ? d.main : avail[0]?.id;
  const Row = ({ on, set, title, desc, disabled, first }) => (
    <div className="flex items-center justify-between gap-3" style={{ padding: "13px 0", borderTop: first ? "none" : `1px solid ${C.line}` }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 14.5, color: C.ink }}>{title}</div>
        <div style={{ fontSize: 13, color: C.sub, marginTop: 2, lineHeight: 1.5 }}>{desc}</div>
      </div>
      <button type="button" className={`pv-switch ${on ? "on" : ""}`} role="switch" aria-checked={on} aria-label={title} disabled={disabled} style={disabled ? { opacity: 0.5, cursor: "default" } : undefined} onClick={() => set(!on)} />
    </div>
  );
  return (
    <>
      <div style={{ border: `1px solid ${C.line}`, borderRadius: 16, padding: "2px 16px", marginBottom: 18 }}>
        <Row first on={d.req !== false} set={(v) => up({ req: v })} title="프빗 예약 요청 받기" desc="손님이 날짜·시간·인원을 적어 보내면 호스트 센터에 모여요. 확정이나 거절을 누르면 손님에게 답이 가요." />
        {d.req !== false && <Row on={d.notify !== false} set={(v) => up({ notify: v })} title="새 요청을 이메일로 알림" desc="요청이 들어오면 가입한 이메일로 바로 알려드려요." />}
        <Row on={!!d.sms} set={(v) => up({ sms: v })} disabled={!d.tel && !d.sms} title="문자 문의 받기" desc={d.tel ? `상세 페이지에 ${d.tel} 번호로 문자를 보내는 버튼이 생겨요.` : "위에 공개 전화번호를 적으면 켤 수 있어요."} />
      </div>
      <F id="main" label="상세 페이지 맨 위에 둘 버튼" error={err.main} hint="손님이 가장 먼저 누르게 되는 버튼이에요. 평소 가장 빨리 답할 수 있는 방법을 고르세요. 전화·카카오톡·예약 페이지는 위에 적어야 고를 수 있어요.">
        <div className="flex flex-wrap gap-2">
          {avail.map((c) => <button key={c.id} type="button" className={`pv-chip ${main === c.id ? "on" : ""}`} aria-pressed={main === c.id} style={{ padding: "10px 16px", fontSize: 14 }} onClick={() => up({ main: c.id })}>{c.name}</button>)}
          {!avail.length && <span style={{ fontSize: 13.5, color: C.sub }}>고를 수 있는 방법이 없어요</span>}
        </div>
      </F>
    </>
  );
}

/* ---------- 4. 확인·신청 ---------- */
function StepReview({ d, photos, goto, agree, setAgree, err }) {
  const rows = [
    [0, "공간", `${d.name} · ${d.c3}`], [0, "이용 형태", FORMS.find((x) => x.id === d.form)?.name], [0, "주소", [d.addr, d.addrDetail].filter(Boolean).join(", ")], [0, "담당자", `${d.manager} · ${d.phone} (비공개)`],
    [1, "인원", capText(d)], [1, "요금", [priceText(d), d.unit === "hour" && d.minHours > 0 && `최소 ${d.minHours}시간`].filter(Boolean).join(" · ")], [1, "운영 시간", hoursText(d)], [1, "시설", amenLabels(d).join(", ") || "선택 안 함"], [1, "취소·환불", cancelText(d)],
    [2, "사진", `${photos.length}장`], [2, "연락·예약", [d.tel && `전화 ${d.tel}`, d.naver && "네이버지도", d.reserve && "예약 페이지", instaUrl(d.insta) && "인스타그램", d.kakao && "카카오톡 채널", d.home && "홈페이지"].filter(Boolean).join(", ") || "적지 않음"],
    [2, "문의 받기", channelsOf(d).map((c) => c.name + (c.id === (channelsOf(d).some((x) => x.id === d.main) ? d.main : channelsOf(d)[0]?.id) ? " (맨 위)" : "")).join(", ") || "없음"],
  ];
  return (
    <>
      <Title sub="손님에게는 이렇게 보여요. 틀린 곳이 있으면 오른쪽 '수정'을 눌러주세요.">마지막으로 확인해 주세요</Title>
      <div style={{ border: `1px solid ${C.line}`, borderRadius: 18, overflow: "hidden", marginBottom: 18 }}>
        {photos[0] && <img src={photoUrl(photos[0])} alt="대표 사진" style={{ width: "100%", height: "clamp(180px, 40vw, 280px)", objectFit: "cover", display: "block" }} />}
        <div style={{ padding: "14px 16px 16px" }}>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: C.violet }}>{d.c3} · {d.sido} {d.sigungu}</div>
          <div style={{ fontSize: 19, fontWeight: 900, color: C.ink, marginTop: 3 }}>{d.name}</div>
          <div style={{ fontSize: 15, fontWeight: 900, color: C.ink, marginTop: 4 }}>{priceText(d)} <span style={{ fontSize: 13, fontWeight: 600, color: C.sub }}>· {capText(d)}</span></div>
          <p style={{ fontSize: 14, color: C.text, lineHeight: 1.7, margin: "10px 0 0", whiteSpace: "pre-wrap" }}>{d.intro}</p>
        </div>
      </div>
      <dl style={{ margin: 0 }}>
        {rows.map(([s, k, v]) => (
          <div key={k} className="flex items-start gap-3" style={{ padding: "11px 0", borderTop: `1px solid ${C.line}`, fontSize: 14 }}>
            <dt style={{ width: 74, flexShrink: 0, color: C.sub, fontWeight: 700 }}>{k}</dt>
            <dd style={{ flex: 1, minWidth: 0, margin: 0, color: C.ink, lineHeight: 1.55, overflowWrap: "anywhere" }}>{v}</dd>
            <button type="button" className="pv-link flex items-center gap-1" style={{ fontSize: 12.5, flexShrink: 0 }} onClick={() => goto(s)} aria-label={`${k} 수정`}><Pencil size={12} /> 수정</button>
          </div>
        ))}
      </dl>
      <div id="f-agree" style={{ marginTop: 16 }}>
        <label className="flex items-start gap-3" style={{ cursor: "pointer", background: agree ? C.violetSoft : C.bg, border: `1.5px solid ${err.agree ? C.coral : agree ? C.violet : C.line}`, borderRadius: 15, padding: "15px 16px" }}>
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 22, height: 22, accentColor: C.violet, flexShrink: 0, marginTop: 1 }} />
          <span style={{ fontSize: 14, color: C.text, lineHeight: 1.65 }}><b style={{ color: C.ink }}>아래 내용을 확인했고 동의합니다</b><br />직접 운영하거나 등록 권한이 있는 공간이고, 적은 내용과 사진은 사실이에요. 예약한 팀만 쓰는 공간이 아니거나 내용이 사실과 다르면 노출이 중지될 수 있어요. 운영 안내를 위한 전화·문자·이메일 연락을 받는 데 동의해요.</span>
        </label>
        {err.agree && <div role="alert" style={{ fontSize: 13, color: C.coral, fontWeight: 700, marginTop: 6 }}>{err.agree}</div>}
      </div>
    </>
  );
}

function Done({ d, res, again, notify }) {
  const live = res?.live;
  const pid = res?.space?.publicId;
  const steps = live
    ? [["지금", "사이트에 올라갔어요. 1분 안에 목록과 검색에도 보여요"], ["문의", "손님 문의는 고르신 방법으로 오고, 예약 요청은 호스트 센터에 모여요"], ["수정", "사진·요금·소개는 호스트 센터에서 언제든 고칠 수 있어요"]]
    : [["지금", "이미 프빗에 있는 공간이라, 본인 공간이 맞는지만 확인해요"], ["확인 후", "영업일 1~2일 안에 지금 페이지가 올려주신 내용으로 바뀌어요"], ["그다음", "호스트 센터에서 직접 고치고 예약 요청을 받을 수 있어요"]];
  return (
    <Container className="py-10">
      <div style={{ ...box, maxWidth: 560, margin: "0 auto", padding: "34px 22px" }} className="pv-up">
        <span style={{ width: 64, height: 64, borderRadius: 999, display: "grid", placeItems: "center", background: "rgba(18,183,106,.12)", margin: "0 auto 16px" }}><CheckCircle2 size={32} color={C.green} /></span>
        <h1 style={{ fontSize: 23, fontWeight: 900, color: C.ink, margin: 0, textAlign: "center" }}>{live ? "등록이 끝났어요" : again ? "보완 내용을 보냈어요" : "요청을 보냈어요"}</h1>
        <p style={{ fontSize: 15, color: C.sub, lineHeight: 1.7, textAlign: "center", margin: "10px 0 20px" }}>{live ? <><b style={{ color: C.ink }}>{d.name}</b>{" "}페이지가 지금 바로 열렸어요.<br />아래에서 어디에 보이는지 확인해 보세요.</> : <><b style={{ color: C.ink }}>{d.name}</b> 내용을 확인하고<br />영업일 기준 1~2일 안에 알려드릴게요.</>}</p>
        {live && pid && (
          <div style={{ border: `1px solid ${C.line}`, borderRadius: 16, padding: "4px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: C.sub, padding: "12px 0 0" }}>우리 공간이 보이는 곳</div>
            <ExposureLinks pid={pid} d={d} notify={notify} />
          </div>
        )}
        <div style={{ background: C.bg, borderRadius: 16, padding: "6px 16px", fontSize: 14 }}>
          {steps.map(([a, b], i) => (
            <div key={a} className="flex gap-3" style={{ padding: "11px 0", borderTop: i ? `1px solid ${C.line}` : "none", lineHeight: 1.5 }}><b style={{ color: C.violet, width: 54, flexShrink: 0 }}>{a}</b><span style={{ color: C.text }}>{b}</span></div>
          ))}
        </div>
        <div className="flex items-start gap-2" style={{ fontSize: 13, color: C.sub, marginTop: 14, lineHeight: 1.55 }}><Info size={14} style={{ flexShrink: 0, marginTop: 2 }} /> 호스트 센터는 가입한 이메일로 로그인하면 언제든 들어갈 수 있어요. 같은 안내를 이메일로도 보내드렸어요.</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" style={{ marginTop: 20 }}>
          <Link to="/host/center" className="pv-btn pv-primary" style={{ padding: 14, borderRadius: 13, fontSize: 15 }}>호스트 센터 가기 <ArrowRight size={15} /></Link>
          <Link to="/host/apply" query={{ new: 1 }} className="pv-btn pv-ghost" style={{ padding: 14, borderRadius: 13, fontSize: 15 }}>다른 공간도 등록</Link>
        </div>
      </div>
    </Container>
  );
}
