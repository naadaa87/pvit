import React, { useState, useMemo, useEffect } from "react";
import { MapPin, Navigation, Phone, Heart, Globe, CalendarDays, ShieldCheck, Check, CheckCircle2, MessageCircle, ArrowRight, ChevronDown, ChevronUp, Info, Wallet, Lock, Sparkles, Flag, Instagram, Share2, Users, Clock } from "lucide-react";
import { C } from "../styles/tokens.js";
import { Link, useRoute } from "../lib/router.jsx";
import { useApp } from "../lib/app-context.jsx";
import { CONFIG, cat1Of, telUrl, regionSlug, isIndexable } from "../lib/data.js";
import { useSEO, ld } from "../lib/seo.jsx";
import { Container, SpaceImg, VerifyBadge, PrivacyTag, PrivacyGrade, VerifyNotice, Breadcrumb, SectionHead } from "../components/ui.jsx";
import { SpaceCard } from "../components/SpaceCard.jsx";
import { BookingRequest } from "../components/BookingRequest.jsx";
import { trackClick, track } from "../lib/track.js";
import { GUIDES_BY_CAT, guideBySlug } from "../content/guides.js";
import { NotFoundPage } from "./StaticPages.jsx";
import { Reviews } from "../components/Reviews.jsx";
import { gameApi } from "../lib/game.js";
import { postApi } from "../lib/store.js";

export function DetailPage({ id }) {
  const { data, wish, toggleWish, notify } = useApp();
  const s = data.byId[id];
  // 호스트 공간은 목록과 따로 불러오므로, 다 불러온 뒤에 없는 공간인지 판단한다
  if (!s && !data.hostReady && typeof window !== "undefined") return <Container className="py-8"><div className="pv-skel" style={{ height: 300 }} /><div className="pv-skel" style={{ height: 34, width: "60%", marginTop: 18 }} /></Container>;
  if (!s) return <NotFoundPage />;
  return <Detail s={s} data={data} wish={wish} toggleWish={toggleWish} notify={notify} />;
}

/* 받침 유무에 따라 은/는, 이/가 */
const josa = (w, a, b) => {
  const c = String(w).trim().slice(-1).charCodeAt(0);
  if (c < 0xac00 || c > 0xd7a3) return /[0-9LMNRlmnr]$/.test(String(w).trim()) ? a : b;
  return (c - 0xac00) % 28 ? a : b;
};

function faqsFor(s) {
  const k = s.kind;
  const form = s.form || k.form;
  const pgText = { S: "독채·단독 대관(S등급)", A: "독립룸(A등급)", B: "구획·부스형(B등급)" }[s.pg];
  return [
    [`${s.n}${josa(s.n, "은", "는")} 어디에 있나요?`, `${s.a || `${s.s} ${s.g !== "확인중" ? s.g : ""}`.trim()}에 있는 ${k.c3}입니다. 정확한 위치와 운영 시간은 네이버지도·구글지도에서 확인하세요.`],
    [`${s.n}${josa(s.n, "은", "는")} 프라이빗한가요?`, pgText ? `프빗 기준으로 ${pgText}에 해당합니다. 이용 형태는 "${form}"입니다.` : `이용 형태는 "${form}"으로 분류되어 있습니다.`],
    s.price
      ? [`${s.n} 요금은 얼마인가요?`, `${s.price}${s.pkNote ? `입니다. ${s.pkNote} 자세한 금액은 요금표에서 확인하세요.` : s.pk ? "부터 시작합니다. 요일(월~목·금·토·일)과 이용 시간대(낮·밤·올데이)에 따라 달라지니 아래 요금표와 예약 페이지에서 확인하세요." : "입니다. 자세한 기준은 이용 안내에서 확인하세요."}${s.cap ? ` 인원은 ${s.cap}입니다.` : ""}`]
      : [`${k.c3} 가격은 보통 얼마인가요?`, `같은 유형 공간의 일반적인 금액대는 ${k.price}입니다. 이 공간의 실제 요금은 공식 예약 채널에서 확인하세요.`],
  ];
}

function Detail({ s, data, wish, toggleWish, notify }) {
  const k = s.kind;
  const form = s.form || k.form; // 공간마다 이용 방식이 다르면 form 을 따로 적는다
  const meta = cat1Of(k.c1);
  const cat = cat1Of(k.c1);
  const liked = wish.has(s.id);
  const verified = s.grade === "A" || s.grade === "B";
  const [qa, setQa] = useState(null);
  const [booking, setBooking] = useState(false);

  const similar = useMemo(() => {
    const same = data.spaces.filter((x) => x.k === s.k && x.id !== s.id);
    const near = same.filter((x) => x.s === s.s && x.g === s.g);
    const local = same.filter((x) => x.s === s.s && x.g !== s.g);
    return [...near, ...local, ...same.filter((x) => x.s !== s.s)].slice(0, 4);
  }, [data, s]);

  const guides = (GUIDES_BY_CAT[k.c1] || []).map(guideBySlug).filter(Boolean);
  const priceText = s.price || k.price;
  const desc = `${s.n} — ${s.s} ${s.g}의 ${k.c3}. ${s.cap ? s.cap + ", " : `${form}, `}${priceText}. ${s.desc} 네이버지도·구글지도로 위치와 최신 정보를 확인하고 공식 채널로 예약하세요.`;

  useSEO({
    title: `${s.n} — ${s.s} ${s.g} ${k.c3}`,
    description: desc.slice(0, 155),
    path: `/space/${s.id}`,
    image: s.img,
    noindex: !isIndexable(s),
    jsonLd: [
      ld.breadcrumb([{ name: "홈", path: "/" }, { name: k.c1, path: `/category/${cat.slug}` }, { name: `${s.s}`, path: `/region/${regionSlug(s.s)}` }, { name: s.n, path: `/space/${s.id}` }]),
      ...(isIndexable(s) ? [ld.place(s), ld.faq(faqsFor(s))] : []),
    ],
  });

  const privacyPoints = s.points || (s.pg === "B"
    ? [form, "부스·칸막이로 시선과 소리를 나눈 구조", "공용 복도·화장실은 다른 이용객과 함께 쓸 수 있음", "예약제 기반 운영"]
    : s.pg === "S"
      ? [form, "예약 시간 동안 공간 전체를 우리 일행만 이용", "다른 팀과 입구·동선이 겹치지 않음", "예약제 기반 운영"]
      : [form, "예약 시간 내 우리 일행만 쓰는 독립된 방", "문으로 닫혀 옆 팀과 시선이 분리됨", "예약제 기반 운영"]);
  // 월~목·금, 토·일 요금이 모두 같으면 평일/주말 두 칸으로 줄여 보여준다 (휴대폰에서 읽기 쉽게)
  const twoCol = !!s.pk?.length && s.pk.every(([, , p]) => p[0] === p[1] && p[2] === p[3]);
  const pkHead = twoCol ? ["평일", "주말·공휴일"] : ["월~목", "금", "토", "일"];
  useEffect(() => { gameApi.act("view", s.id, { c1: k.c1, sido: s.s }); }, [s.id]);
  const share = async () => {
    const url = `${window.location.origin}/space/${s.id}`;
    const text = `${s.n} · ${s.s} ${k.c3} | 프빗`;
    try {
      if (navigator.share) await navigator.share({ title: text, url });
      else { await navigator.clipboard.writeText(url); notify("링크를 복사했어요"); }
      track("share", { ref: s.id });
      gameApi.act("share", s.id);
    } catch { /* 공유 취소 */ }
  };
  const suggest = async () => {
    const memo = window.prompt("어떤 정보가 다른가요? (예: 전화번호가 바뀌었어요)");
    if (!memo || !memo.trim()) return;
    const r = await postApi("/api/contact", { type: "fix", spaceId: s.id, space: s.n, memo: memo.trim().slice(0, 500) });
    notify(r.ok ? "알려주셔서 고마워요. 확인하고 반영할게요." : r.error);
  };
  const faqs = [
    ...faqsFor(s),
    ["정말 우리 일행만 쓰는 건가요?", `이 공간의 이용 방식은 "${form}"으로 분류되어 있어요. 예약 시간 동안 다른 팀과 공간이 겹치지 않는 구조인지, 예약 전 지도·전화로 한 번 더 확인하시길 권해요.`],
    s.pk || s.host
      ? ["가격은 정확한가요?", `${s.grade === "B" ? "운영자의 공식 홈페이지에서 확인한" : "운영자가 직접 등록한"} 기본 요금이에요. 기준 인원을 넘으면 추가 요금이 붙고, 명절·연말 같은 특정일은 달라질 수 있으니 예약할 때 최종 금액을 확인해 주세요.`]
      : ["가격은 정확한가요?", `표시된 "${k.price}"은 동일 유형 공간의 일반적인 금액대예요. 요일·시간·인원에 따라 달라질 수 있으니 예약 채널에서 최종 확인해 주세요.`],
    ["예약은 어떻게 하나요?", verified ? "아래 '예약 요청' 버튼으로 날짜·시간·인원을 보내면 호스트가 확인 후 안내합니다. 네이버예약·전화 등 기존 채널로도 예약할 수 있어요." : "네이버지도에서 해당 공간을 찾은 뒤 네이버예약·전화·홈페이지 등 공식 채널로 예약하시면 됩니다. '예약 요청' 버튼으로 요청서를 만들어 문의에 활용할 수도 있어요."],
  ];

  /* 문의 버튼: 호스트가 고른 방법(s.main)을 맨 위에, 나머지는 그 아래에 */
  const big = { padding: "13px", borderRadius: 13, fontSize: 14.5 };
  const contact = {
    pvit: !s.noReq && ((cls, st, short) => <button key="pvit" className={cls} style={st} onClick={() => setBooking(true)}><CalendarDays size={16} /> {short ? "예약 요청" : "예약 요청하기"}</button>),
    reserve: s.reserve && ((cls, st, short) => <a key="reserve" onClick={() => trackClick("reserve", s.id)} href={s.reserve} target="_blank" rel="noopener noreferrer nofollow" className={cls} style={st}><Globe size={16} /> {short ? "예약 페이지" : /naver/.test(s.reserve) ? "네이버예약·예약 페이지" : "예약 페이지에서 바로 예약"}</a>),
    tel: s.tel && ((cls, st, short) => <a key="tel" onClick={() => trackClick("tel", s.id)} href={telUrl(s.tel)} className={cls} style={st}><Phone size={16} /> {short ? "전화 문의" : `전화 문의 (${s.tel})`}</a>),
    sms: s.sms && s.tel && ((cls, st) => <a key="sms" onClick={() => trackClick("sms", s.id)} href={`sms:${String(s.tel).replace(/[^0-9+]/g, "")}`} className={cls} style={st}><MessageCircle size={16} /> 문자 문의</a>),
    kakao: s.kakao && ((cls, st) => <a key="kakao" onClick={() => trackClick("kakao", s.id)} href={s.kakao} target="_blank" rel="noopener noreferrer nofollow" className={cls} style={st}><MessageCircle size={16} /> 카카오톡 문의</a>),
  };
  const order = [s.main, "pvit", "reserve", "tel", "sms", "kakao"].filter((k, i, arr) => k && contact[k] && arr.indexOf(k) === i);

  const CTA = ({ full }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {order.slice(0, 2).map((k, i) => contact[k](`pv-btn ${i === 0 ? "pv-primary" : "pv-ghost"} w-full`, big))}
      <a onClick={() => trackClick("naver", s.id)} href={s.naver} target="_blank" rel="noopener noreferrer nofollow" className="pv-btn pv-naver w-full" style={{ padding: "13px", borderRadius: 13, fontSize: 14.5 }}>
        <MapPin size={16} /> 네이버지도에서 보기
      </a>
      <a onClick={() => trackClick("google", s.id)} href={s.google} target="_blank" rel="noopener noreferrer nofollow" className="pv-btn pv-goog w-full" style={{ padding: "13px", borderRadius: 13, fontSize: 14.5 }}>
        <Navigation size={16} /> 구글지도에서 보기
      </a>
      {order.slice(2).map((k) => contact[k]("pv-btn pv-ghost w-full", big))}
      {!s.tel && !s.host && (
        <div style={{ fontSize: 12.5, color: C.sub, textAlign: "center", padding: "9px 10px", background: C.bg, borderRadius: 11, lineHeight: 1.5 }}>
          <Phone size={12} style={{ display: "inline", verticalAlign: "-1px" }} /> 전화번호 확인 중 — 지도에서 연락처를 확인해 주세요
        </div>
      )}
      {s.insta && <a onClick={() => trackClick("insta", s.id)} href={s.insta} target="_blank" rel="noopener noreferrer nofollow" className="pv-btn pv-ghost w-full" style={{ padding: "13px", borderRadius: 13, fontSize: 14.5 }}><Instagram size={16} /> 인스타그램</a>}
      {s.home && <a onClick={() => trackClick("home", s.id)} href={s.home} target="_blank" rel="noopener noreferrer nofollow" className="pv-btn pv-ghost w-full" style={{ padding: "13px", borderRadius: 13, fontSize: 14.5 }}><Globe size={16} /> 공식 홈페이지</a>}
      {full && (
        <button className="pv-btn pv-ghost w-full" style={{ padding: "13px", borderRadius: 13, fontSize: 14.5 }} onClick={() => toggleWish(s.id)}>
          <Heart size={16} fill={liked ? C.coral : "none"} color={liked ? C.coral : C.text} /> {liked ? "찜 해제" : "찜하기"}
        </button>
      )}
      {full && (
        <button className="pv-btn pv-ghost w-full" style={{ padding: "13px", borderRadius: 13, fontSize: 14.5 }} onClick={share}>
          <Share2 size={16} /> 공유하기
        </button>
      )}
    </div>
  );

  const Fact = ({ icon: Icon, label, value }) => (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <span style={{ width: 34, height: 34, borderRadius: 10, display: "grid", placeItems: "center", background: `${meta.color}14`, flexShrink: 0 }}><Icon size={16} color={meta.color} /></span>
      <div>
        <div style={{ fontSize: 11.5, color: C.sub, fontWeight: 700 }}>{label}</div>
        <div style={{ fontSize: 14, color: C.ink, fontWeight: 800, marginTop: 2 }}>{value}</div>
      </div>
    </div>
  );

  return (
    <Container className="py-7">
      <Breadcrumb items={[{ name: "홈", to: "/" }, { name: k.c1, to: `/category/${cat.slug}` }, { name: s.s, to: `/region/${regionSlug(s.s)}` }, { name: s.n }]} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
        <div className="lg:col-span-2">
          <SpaceImg space={s} style={{ height: "clamp(220px, 38vw, 380px)", borderRadius: 20 }} iconSize={72} />
          {!s.img && (
            <div style={{ fontSize: 12, color: C.sub, marginTop: 8, display: "flex", alignItems: "center", gap: 6 }}>
              <Info size={13} /> 대표 사진 준비 중 — 호스트 등록 시 실제 공간 사진이 표시됩니다.
            </div>
          )}

          <div style={{ marginTop: 18 }}>
            <div className="flex items-center gap-2" style={{ flexWrap: "wrap" }}>
              <VerifyBadge grade={s.grade} v={s.v} size="lg" />
              <PrivacyGrade pg={s.pg} />
              <PrivacyTag form={form} />
            </div>
            <h1 style={{ fontSize: "clamp(22px, 4vw, 32px)", fontWeight: 900, color: C.ink, letterSpacing: "-0.02em", margin: "12px 0 6px" }}>{s.n}</h1>
            <div className="flex items-center gap-2" style={{ fontSize: 14, color: C.sub, fontWeight: 600, flexWrap: "wrap" }}>
              <Link to={`/category/${cat.slug}`} style={{ color: meta.color, fontWeight: 800, textDecoration: "none" }}>{k.c3}</Link>
              <span>·</span>
              <Link to={`/region/${regionSlug(s.s)}`} className="flex items-center gap-1" style={{ color: C.sub, textDecoration: "none" }}><MapPin size={13} /> {s.s} {s.g}</Link>
              <span>·</span>
              <span>{s.id}</span>
            </div>
          </div>

          <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 18, padding: 20, marginTop: 18 }}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Fact icon={Wallet} label={s.price ? "요금" : "예상 금액대"} value={priceText} />
              <Fact icon={Lock} label="이용 방식" value={form} />
              <Fact icon={MapPin} label="위치" value={s.a || `${s.s} ${s.g}`} />
              {s.cap ? <Fact icon={Users} label="인원" value={s.cap} /> : <Fact icon={Sparkles} label="세부 유형" value={k.c3} />}
            </div>
          </div>

          {/* 휴대폰에서는 옆 칸이 없으므로 문의·예약 버튼을 본문 위쪽에 모두 보여준다 */}
          <section className="lg:hidden" style={{ marginTop: 18 }} aria-label="문의·예약">
            <h2 style={{ fontSize: 16.5, fontWeight: 900, color: C.ink, marginBottom: 10 }}>문의·예약</h2>
            <CTA />
          </section>

          <section style={{ marginTop: 26 }}>
            <h2 style={{ fontSize: 19, fontWeight: 900, color: C.ink, marginBottom: 10 }}>공간 소개</h2>
            {(s.intro ? s.intro.split(/\n\s*\n/) : [s.desc]).map((para, i) => (
              <p key={i} style={{ fontSize: 15, color: C.text, lineHeight: 1.75, margin: i ? "10px 0 0" : 0 }}>{para}</p>
            ))}
            <div className="flex flex-wrap gap-1.5" style={{ marginTop: 12 }}>
              {k.tags.map((t) => <Link key={t} to="/search" query={{ tag: t }} className="pv-chip">#{t}</Link>)}
            </div>
            {s.imgs?.length > 1 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 8, marginTop: 16 }}>
                {s.imgs.slice(1).map((src, i) => (
                  <a key={src} href={src} target="_blank" rel="noopener noreferrer" style={{ display: "block", borderRadius: 12, overflow: "hidden", aspectRatio: "4 / 3", background: C.bg }}>
                    <img src={src} alt={`${s.n} 사진 ${i + 2}`} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  </a>
                ))}
              </div>
            )}
          </section>

          {s.pk?.length > 0 && (
            <section style={{ marginTop: 26 }}>
              <h2 style={{ fontSize: 19, fontWeight: 900, color: C.ink, marginBottom: 6 }}>요금표</h2>
              <p style={{ fontSize: 13.5, color: C.sub, marginBottom: 12 }}>{s.pkNote || `${s.cap} 기준 요금이에요.`}{s.fee ? ` ${s.fee}.` : ""}</p>
              <div style={{ overflowX: "auto", background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                  <thead>
                    <tr style={{ background: C.bg }}>
                      {["시간대", ...pkHead].map((h) => <th key={h} scope="col" style={{ padding: "11px 12px", textAlign: h === "시간대" ? "left" : "right", whiteSpace: "nowrap", fontWeight: 800, color: C.sub, fontSize: 12.5 }}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {s.pk.map(([label, hrs, p]) => (
                      <tr key={label + hrs} style={{ borderTop: `1px solid ${C.line}` }}>
                        <th scope="row" style={{ padding: "11px 12px", textAlign: "left", fontWeight: 800, color: C.ink, minWidth: 104, wordBreak: "keep-all" }}>
                          {label}<div style={{ fontSize: 12, color: C.sub, fontWeight: 600, marginTop: 2 }}><Clock size={11} style={{ display: "inline", verticalAlign: "-1px" }} /> {hrs}</div>
                        </th>
                        {(twoCol ? [p[0], p[2]] : p).map((v, i) => <td key={i} style={{ padding: "11px 12px", textAlign: "right", fontWeight: 700, color: v ? C.ink : C.sub, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{v ? (v % 10000 === 0 ? `${v / 10000}만원` : `${(v / 10000).toFixed(1)}만원`) : "—"}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p style={{ fontSize: 12, color: C.sub, marginTop: 8 }}>만원 단위로 표시했어요. — 표시는 해당 요일에 그 시간대 상품이 없다는 뜻이에요. 특정일 요금과 예약 가능 여부는 예약 페이지에서 확인하세요.</p>
            </section>
          )}

          {(s.info?.length > 0 || s.amen?.length > 0) && (
            <section style={{ marginTop: 26 }}>
              <h2 style={{ fontSize: 19, fontWeight: 900, color: C.ink, marginBottom: 12 }}>이용 안내</h2>
              {s.amen?.length > 0 && (
                <div className="flex flex-wrap gap-2" style={{ marginBottom: 12 }}>
                  {s.amen.map((a) => (
                    <span key={a} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 12, background: C.violetSoft, fontSize: 13, fontWeight: 700, color: C.violet }}>
                      <Check size={13} strokeWidth={3} /> {a}
                    </span>
                  ))}
                </div>
              )}
              <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 16, overflow: "hidden" }}>
                {(s.info || []).map(([label, text], i) => (
                  <div key={label} style={{ display: "grid", gridTemplateColumns: "84px 1fr", gap: 12, padding: "12px 16px", borderTop: i ? `1px solid ${C.line}` : "none", fontSize: 13.5, lineHeight: 1.6 }}>
                    <span style={{ color: C.sub, fontWeight: 800 }}>{label}</span>
                    <span style={{ color: C.text, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{text}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section style={{ background: `linear-gradient(135deg, ${C.ink}, #17103A)`, borderRadius: 20, padding: "clamp(20px, 3.5vw, 30px)", marginTop: 26 }}>
            <div className="flex items-center gap-2" style={{ marginBottom: 14 }}>
              <ShieldCheck size={20} color={C.violet2} />
              <h2 style={{ fontSize: 18.5, fontWeight: 900, color: "#fff", margin: 0 }}>이 공간이 프라이빗한 이유</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {privacyPoints.map((p) => (
                <div key={p} className="flex items-center gap-2.5" style={{ background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 12, padding: "12px 14px" }}>
                  <Check size={15} color={C.green} strokeWidth={3} style={{ flexShrink: 0 }} />
                  <span style={{ color: "#fff", fontSize: 13.5, fontWeight: 700 }}>{p}</span>
                </div>
              ))}
            </div>
          </section>

          <section style={{ marginTop: 26 }}>
            <h2 style={{ fontSize: 19, fontWeight: 900, color: C.ink, marginBottom: 6 }}>예약 전 체크포인트</h2>
            <p style={{ fontSize: 13.5, color: C.sub, marginBottom: 12 }}>이 유형의 공간을 고를 때 꼭 확인하면 좋은 항목이에요. 지도·전화로 문의 시 참고하세요.</p>
            <div className="flex flex-wrap gap-2">
              {k.checks.map((c) => (
                <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 12, background: "#fff", border: `1.5px solid ${C.line}`, fontSize: 13.5, fontWeight: 700, color: C.text }}>
                  <CheckCircle2 size={14} color={meta.color} /> {c}
                </span>
              ))}
            </div>
          </section>

          {guides.length > 0 && (
            <section style={{ marginTop: 26 }}>
              <h2 style={{ fontSize: 19, fontWeight: 900, color: C.ink, marginBottom: 10 }}>이 유형을 고를 때 읽으면 좋은 글</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {guides.map((g) => (
                  <Link key={g.slug} to={`/guide/${g.slug}`} className="pv-card" style={{ display: "block", textDecoration: "none", background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: "13px 16px" }}>
                    <div style={{ fontWeight: 800, fontSize: 14.5, color: C.ink }}>{g.title}</div>
                    <div className="pv-clamp1" style={{ fontSize: 12.5, color: C.sub, marginTop: 3 }}>{g.description}</div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <Reviews space={s} />

          <section style={{ marginTop: 26 }}>
            <h2 style={{ fontSize: 19, fontWeight: 900, color: C.ink, marginBottom: 10 }}>자주 묻는 질문</h2>
            {faqs.map(([q, a], i) => (
              <div key={i} style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, marginBottom: 8, overflow: "hidden" }}>
                <button onClick={() => setQa(qa === i ? null : i)} className="w-full flex items-center justify-between" style={{ background: "none", border: "none", cursor: "pointer", padding: "15px 18px", textAlign: "left" }} aria-expanded={qa === i}>
                  <span style={{ fontWeight: 800, fontSize: 14.5, color: C.ink }}>Q. {q}</span>
                  {qa === i ? <ChevronUp size={17} color={C.sub} /> : <ChevronDown size={17} color={C.sub} />}
                </button>
                {qa === i && <div className="pv-up" style={{ padding: "0 18px 16px", fontSize: 14, color: C.sub, lineHeight: 1.7 }}>{a}</div>}
              </div>
            ))}
          </section>

          <div style={{ marginTop: 22, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 12.5, color: C.sub }}>
            {s.host ? <span>호스트가 직접 관리하는 정보예요</span> : <span>이 공간을 운영하시나요? <Link to="/host/apply" query={{ claim: s.id }} className="pv-link">호스트로 등록하고 정보를 직접 관리하세요</Link></span>}
            <button className="pv-link flex items-center gap-1" style={{ fontSize: 12.5, color: C.sub }} onClick={suggest}><Flag size={12} /> 정보 수정 제안</button>
          </div>
        </div>

        <aside className="hidden lg:block">
          <div style={{ position: "sticky", top: 84 }}>
            <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 20, padding: 20, boxShadow: "0 12px 34px rgba(16,22,43,.08)" }}>
              <div style={{ fontSize: 12.5, color: C.sub, fontWeight: 700 }}>{s.price ? "요금" : "예상 금액대"}</div>
              <div style={{ fontSize: 23, fontWeight: 900, color: C.ink, margin: "4px 0 14px" }}>{priceText}</div>
              {s.cap && <div style={{ fontSize: 13, color: C.sub, fontWeight: 700, margin: "-8px 0 14px" }}><Users size={13} style={{ display: "inline", verticalAlign: "-2px" }} /> {s.cap}</div>}
              <CTA full />
              <div style={{ borderTop: `1px solid ${C.line}`, marginTop: 16, paddingTop: 13, fontSize: 12, color: C.sub, lineHeight: 1.6 }}>
                {s.naverUrl
                  ? <>네이버지도 버튼은 이 공간의 네이버 플레이스로 바로 연결됩니다.{s.brand ? ` ${s.brand}이 직접 운영하는 지점이에요.` : ""}</>
                  : <>지도 버튼은 <b>{s.q}</b> 검색 결과로 연결됩니다. 실제 운영 여부·가격을 꼭 확인하세요.</>}
              </div>
            </div>
            {!verified && <div style={{ marginTop: 12 }}><VerifyNotice compact /></div>}
          </div>
        </aside>
      </div>

      {/* 모바일 하단 고정 CTA */}
      <div className="lg:hidden" style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 90, background: "rgba(255,255,255,.94)", backdropFilter: "blur(10px)", borderTop: `1px solid ${C.line}`, padding: "10px 14px calc(10px + env(safe-area-inset-bottom))" }}>
        <div style={{ display: "grid", gridTemplateColumns: "44px 1fr 1fr", gap: 8 }}>
          <button onClick={() => toggleWish(s.id)} className="pv-btn pv-ghost" style={{ borderRadius: 12, padding: 0 }} aria-label="찜">
            <Heart size={17} fill={liked ? C.coral : "none"} color={liked ? C.coral : C.text} />
          </button>
          {order[0] ? contact[order[0]]("pv-btn pv-primary", { padding: "12px 6px", borderRadius: 12, fontSize: 13.5 }, true) : <a href={s.google} target="_blank" rel="noopener noreferrer nofollow" className="pv-btn pv-goog" style={{ padding: "12px 6px", borderRadius: 12, fontSize: 13.5 }}><Navigation size={15} /> 구글지도</a>}
          <a onClick={() => trackClick("naver", s.id)} href={s.naver} target="_blank" rel="noopener noreferrer nofollow" className="pv-btn pv-naver" style={{ padding: "12px 6px", borderRadius: 12, fontSize: 13.5 }}><MapPin size={15} /> 네이버지도</a>
        </div>
      </div>
      <div className="lg:hidden" style={{ height: 66 }} />

      {similar.length > 0 && (
        <div style={{ marginTop: 40 }}>
          <SectionHead eyebrow="SIMILAR" title="비슷한 공간 더 보기" action={`${k.c3} 전체`} to={`/category/${cat.slug}`} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {similar.map((x) => <SpaceCard key={x.id} space={x} compact />)}
          </div>
        </div>
      )}

      <BookingRequest space={s} open={booking} onClose={() => setBooking(false)} />
    </Container>
  );
}
