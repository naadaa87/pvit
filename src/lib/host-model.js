/* ------------------------------------------------------------
   호스트 공간 등록 데이터 모델 — 화면(브라우저)과 서버(functions)가 같이 쓴다
   - EMPTY       : 새 신청서 기본값
   - checkStep   : 단계별 필수 항목 검사 (화면 안내와 서버 검사가 항상 같다)
   - cleanData   : 서버 저장 전 정리 (길이 제한, 링크 형식, 숫자)
   - toPublic    : 등록된 공간 → 사이트 공개 형식 (spaces.json 과 같은 필드)
   - exposure    : 등록된 공간이 사이트 어디에 보이는지 (호스트 안내용 링크)
   React·브라우저 기능을 쓰지 않는다.
   ------------------------------------------------------------ */
import { CAT_SLUGS, KIND_SLUGS, REGION_SLUGS } from "../content/taxonomy.js";

export const MAX_PHOTOS = 15;
export const MIN_PHOTOS = 3; // 검수 없이 바로 노출되므로, 공간이 실제로 보이는 사진을 3장은 받는다
export const GOOD_PHOTOS = 5;

export const FORMS = [
  { id: "S", name: "공간 전체를 한 팀이 써요", desc: "독채, 층 전체, 매장 통대관" },
  { id: "A", name: "문이 닫히는 방을 한 팀이 써요", desc: "독립룸 (다른 방에는 다른 팀이 있을 수 있음)" },
];

export const PRIVACY_POINTS = [
  "칸막이·커튼이 아니라 벽과 문으로 나뉜 공간이에요",
  "같은 시간에 다른 팀이 이 공간을 함께 쓰지 않아요",
  "예약제로 운영해요",
  "이용 중에 외부인이 들어오지 않아요",
];

export const PRICE_UNITS = [
  { id: "hour", name: "시간당", unit: "시간당" },
  { id: "pkg", name: "1회(타임·패키지)", unit: "1회" },
  { id: "person", name: "1인당", unit: "1인" },
  { id: "night", name: "1박", unit: "1박" },
];

export const AMENITIES = [
  ["parking", "주차 가능"], ["wifi", "와이파이"], ["toilet", "전용 화장실"], ["shower", "샤워실"],
  ["food", "음식 반입"], ["cook", "조리 가능"], ["karaoke", "노래방 기기"], ["beam", "빔프로젝터"],
  ["tv", "TV·OTT"], ["game", "게임기·보드게임"], ["bbq", "바베큐"], ["bath", "욕조·스파"],
  ["soundproof", "방음"], ["stay", "숙박 가능"], ["pet", "반려동물 동반"], ["kids", "아이 동반"],
  ["unmanned", "무인 입장"], ["elevator", "엘리베이터"],
];
const AMEN = Object.fromEntries(AMENITIES);

export const CANCEL_POLICIES = [
  { id: "std", name: "표준", desc: "3일 전까지 전액, 2일 전 70%, 1일 전 50%, 당일 환불 불가" },
  { id: "flex", name: "유연", desc: "24시간 전까지 전액, 이후 50%, 당일 환불 불가" },
  { id: "strict", name: "엄격", desc: "7일 전까지 전액, 3일 전까지 50%, 이후 환불 불가" },
  { id: "custom", name: "직접 입력", desc: "우리 공간 규정을 그대로 적을게요" },
];

/* 손님 문의를 받는 방법 — 호스트가 고르고, 그중 하나(main)를 상세 페이지 맨 위 버튼으로 둔다 */
export const CHANNELS = [
  { id: "pvit", name: "프빗 예약 요청", cta: "예약 요청하기", desc: "날짜·인원이 적힌 요청서가 호스트 센터와 이메일로 와요" },
  { id: "tel", name: "전화", cta: "전화 문의", desc: "손님이 공개 전화번호로 바로 전화해요", need: "tel" },
  { id: "sms", name: "문자", cta: "문자 문의", desc: "손님이 공개 전화번호로 문자를 보내요", need: "tel" },
  { id: "kakao", name: "카카오톡", cta: "카카오톡 문의", desc: "카카오톡 채널이나 오픈채팅으로 받아요", need: "kakao" },
  { id: "reserve", name: "예약 페이지", cta: "예약 페이지에서 예약", desc: "네이버예약처럼 쓰고 있는 예약 페이지로 보내요", need: "reserve" },
];
/* 지금 입력한 내용으로 쓸 수 있는 문의 방법 */
export const channelsOf = (d) => CHANNELS.filter((c) => (c.id === "pvit" ? d.req !== false : c.id === "sms" ? d.sms && d.tel : !!d[c.need]));

export const EMPTY = {
  name: "", c1: "", c3: "", form: "", privacyOk: false,
  addr: "", addrDetail: "", sido: "", sigungu: "",
  manager: "", phone: "", bizNo: "",
  base: 2, max: 8, area: "", open: "10:00", close: "22:00", all24: false,
  amen: [], amenEtc: "",
  unit: "hour", weekday: "", weekend: "", minHours: 2, extra: "", deposit: "", priceNote: "",
  intro: "", route: "", parking: "",
  cancel: "std", cancelCustom: "",
  tel: "", naver: "", reserve: "", home: "", insta: "", kakao: "",
  main: "pvit", req: true, sms: false, notify: true,
};

/* 승인 뒤 바꾸면 다시 확인이 필요한 항목 */
export const KEY_FIELDS = ["name", "c1", "c3", "form", "addr", "addrDetail", "sido", "sigungu"];
export const KEY_LABEL = "이름·유형·주소";

const phoneOk = (v) => /^0\d{8,10}$/.test(String(v || "").replace(/[^0-9]/g, ""));
const won = (v) => Number(String(v ?? "").replace(/[^0-9]/g, "")) || 0;

/* 단계: 0 기본 · 1 소개·요금 · 2 사진·연락처 */
export function checkStep(step, d, photoCount = 0) {
  const e = {};
  if (step === 0) {
    if (!String(d.name || "").trim()) e.name = "공간 이름을 적어주세요";
    if (!d.c1) e.c1 = "공간 종류를 골라주세요";
    else if (!String(d.c3 || "").trim()) e.c3 = "세부 종류를 골라주세요";
    if (!d.form) e.form = "이용 형태를 골라주세요";
    if (!d.privacyOk) e.privacyOk = "네 가지에 모두 해당하는지 확인해 주세요";
    if (!String(d.addr || "").trim()) e.addr = "주소를 입력해 주세요";
    else if (!d.sido) e.addr = "시·도부터 적어주세요 (예: 서울 마포구 …)";
    if (!String(d.manager || "").trim()) e.manager = "담당자 이름을 적어주세요";
    if (!phoneOk(d.phone)) e.phone = "휴대폰 번호를 확인해 주세요";
  }
  if (step === 1) {
    if (!(Number(d.max) >= 1)) e.people = "최대 인원을 적어주세요";
    else if (Number(d.max) < Number(d.base)) e.people = "최대 인원이 기준 인원보다 적어요";
    if (won(d.weekday) < 1000) e.weekday = "요금을 원 단위로 적어주세요 (예: 30,000)";
    if (String(d.intro || "").trim().length < 20) e.intro = "소개를 20자 이상 적어주세요";
    if (d.cancel === "custom" && !String(d.cancelCustom || "").trim()) e.cancelCustom = "취소·환불 규정을 적어주세요";
  }
  if (step === 2) {
    if (photoCount < MIN_PHOTOS) e.photos = `사진을 ${MIN_PHOTOS}장 이상 올려주세요 (지금 ${photoCount}장)`;
    if (d.tel && !phoneOk(d.tel) && !/^1\d{7}$/.test(String(d.tel).replace(/[^0-9]/g, ""))) e.tel = "전화번호를 확인해 주세요";
    for (const [k, label] of [["naver", "네이버지도"], ["reserve", "예약 페이지"], ["home", "홈페이지"], ["kakao", "카카오톡 채널"]]) {
      if (d[k] && !cleanUrl(d[k])) e[k] = `${label} 주소를 확인해 주세요`;
    }
    if (d.insta && !instaUrl(d.insta)) e.insta = "인스타그램 아이디를 확인해 주세요";
    // 문의 받는 방법: 고른 방법에 필요한 연락처가 있어야 한다
    const main = d.main || "pvit";
    if ((d.sms || main === "tel" || main === "sms") && !d.tel && !e.tel) e.tel = "전화·문자로 받으려면 공개 전화번호를 적어주세요";
    if (main === "kakao" && !d.kakao && !e.kakao) e.kakao = "카카오톡으로 받으려면 채널·오픈채팅 주소를 적어주세요";
    if (main === "reserve" && !d.reserve && !e.reserve) e.reserve = "예약 페이지 주소를 적어주세요";
    if (!channelsOf(d).length) e.main = "손님이 연락할 방법이 하나는 있어야 해요";
    else if (main === "pvit" && d.req === false) e.main = "프빗 예약 요청을 꺼 두셨어요. 맨 위에 보여줄 다른 방법을 골라주세요";
  }
  return e;
}
export function firstProblem(d, photoCount) {
  for (let s = 0; s < 3; s++) {
    const e = checkStep(s, d, photoCount);
    const k = Object.keys(e)[0];
    if (k) return { step: s, field: k, error: e[k], errors: e };
  }
  return null;
}

/* ---------- 정리 ---------- */
/* 앱에서 '공유'로 복사하면 글과 주소가 섞여 온다 → 주소만 뽑는다. http(s) 만 허용 */
export function cleanUrl(v) {
  let s = String(v || "").trim();
  if (!s) return "";
  const m = s.match(/https?:\/\/[^\s"'<>]+/i);
  if (m) s = m[0];
  else if (/^[\w-]+(\.[\w-]+)+([/?#][^\s"'<>]*)?$/.test(s)) s = "https://" + s;
  else return "";
  try {
    const u = new URL(s);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href.slice(0, 500) : "";
  } catch { return ""; }
}
export function instaUrl(v) {
  const s = String(v || "").trim();
  if (!s) return "";
  if (/instagram\.com/i.test(s)) return cleanUrl(s);
  const id = s.replace(/^@/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(id) ? `https://www.instagram.com/${id}` : "";
}
export function fmtPhone(v) {
  const n = String(v || "").replace(/[^0-9]/g, "").slice(0, 12);
  if (/^1[5-9]\d\d/.test(n)) return n.length > 4 ? `${n.slice(0, 4)}-${n.slice(4, 8)}` : n;
  if (n.startsWith("02")) {
    if (n.length <= 2) return n;
    if (n.length <= 5) return `${n.slice(0, 2)}-${n.slice(2)}`;
    return n.length <= 9 ? `${n.slice(0, 2)}-${n.slice(2, 5)}-${n.slice(5)}` : `${n.slice(0, 2)}-${n.slice(2, 6)}-${n.slice(6, 10)}`;
  }
  if (n.length <= 3) return n;
  if (n.length <= 6) return `${n.slice(0, 3)}-${n.slice(3)}`;
  return n.length <= 10 ? `${n.slice(0, 3)}-${n.slice(3, 6)}-${n.slice(6)}` : `${n.slice(0, 3)}-${n.slice(3, 7)}-${n.slice(7)}`;
}

const SIDO = [
  ["서울", /^서울/], ["경기", /^경기/], ["인천", /^인천/], ["부산", /^부산/], ["대구", /^대구/], ["광주", /^광주/],
  ["대전", /^대전/], ["울산", /^울산/], ["세종", /^세종/], ["강원", /^강원/], ["충북", /^(충북|충청북)/], ["충남", /^(충남|충청남)/],
  ["전북", /^(전북|전라북)/], ["전남", /^(전남|전라남)/], ["경북", /^(경북|경상북)/], ["경남", /^(경남|경상남)/], ["제주", /^제주/],
];
export const sidoOf = (v) => (SIDO.find(([, re]) => re.test(String(v || "").trim())) || [""])[0];
export function parseAddr(addr) {
  const t = String(addr || "").trim().split(/\s+/);
  const sido = sidoOf(t[0]);
  if (!sido) return { sido: "", sigungu: "" };
  if (sido === "세종") return { sido, sigungu: "세종시" };
  const a = t[1] || "", b = t[2] || "";
  if (/시$/.test(a) && /구$/.test(b)) return { sido, sigungu: `${a} ${b}` };
  return { sido, sigungu: /(시|군|구)$/.test(a) ? a : "" };
}

export function cleanData(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const t = (k, n) => String(r[k] ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, n);
  const int = (k, lo, hi, d) => { const v = Math.round(Number(r[k])); return isFinite(v) && v >= lo ? Math.min(v, hi) : d; };
  const time = (k, d) => (/^\d{2}:\d{2}$/.test(r[k]) ? r[k] : d);
  const pick = (k, list, d) => (list.includes(r[k]) ? r[k] : d);
  const addr = t("addr", 200);
  const pa = parseAddr(addr);
  const out = {
    name: t("name", 60), c1: t("c1", 20), c3: t("c3", 20), form: pick("form", ["S", "A"], ""), privacyOk: r.privacyOk === true,
    addr, addrDetail: t("addrDetail", 100), sido: pa.sido || sidoOf(r.sido), sigungu: pa.sigungu || t("sigungu", 20),
    manager: t("manager", 30), phone: fmtPhone(r.phone), bizNo: t("bizNo", 14),
    base: int("base", 1, 1000, 1), max: int("max", 1, 1000, 1), area: t("area", 20),
    open: time("open", "10:00"), close: time("close", "22:00"), all24: r.all24 === true,
    amen: (Array.isArray(r.amen) ? r.amen : []).filter((x) => AMEN[x]).slice(0, 30), amenEtc: t("amenEtc", 120),
    unit: pick("unit", PRICE_UNITS.map((u) => u.id), "hour"),
    weekday: won(r.weekday) || "", weekend: won(r.weekend) || "",
    minHours: Math.min(24, Math.max(0, Number(r.minHours) || 0)), extra: won(r.extra) || "", deposit: won(r.deposit) || "", priceNote: t("priceNote", 300),
    intro: t("intro", 3000), route: t("route", 300), parking: t("parking", 200),
    cancel: pick("cancel", CANCEL_POLICIES.map((p) => p.id), "std"), cancelCustom: t("cancelCustom", 500),
    tel: fmtPhone(r.tel), naver: cleanUrl(r.naver) || t("naver", 500), reserve: cleanUrl(r.reserve) || t("reserve", 500), home: cleanUrl(r.home) || t("home", 500),
    insta: t("insta", 200), kakao: cleanUrl(r.kakao) || t("kakao", 500),
    main: pick("main", CHANNELS.map((c) => c.id), "pvit"), req: r.req !== false, sms: r.sms === true, notify: r.notify !== false,
  };
  if (!channelsOf(out).some((c) => c.id === out.main)) out.main = channelsOf(out)[0]?.id || "pvit";
  return out;
}

/* ---------- 표시용 ---------- */
export const wonText = (v) => {
  const n = won(v);
  if (!n) return "";
  if (n % 10000 === 0) return `${(n / 10000).toLocaleString("ko-KR")}만원`;
  if (n > 10000 && n % 1000 === 0) return `${n / 10000}만원`;
  return `${n.toLocaleString("ko-KR")}원`;
};
export function priceText(d) {
  const u = PRICE_UNITS.find((x) => x.id === d.unit)?.unit || "";
  const wd = wonText(d.weekday), we = wonText(d.weekend);
  if (!wd) return "";
  return we && we !== wd ? `${u} ${wd} (주말 ${we})` : `${u} ${wd}`;
}
export const capText = (d) => (Number(d.base) > 1 && Number(d.base) !== Number(d.max) ? `기준 ${d.base}명 · 최대 ${d.max}명` : `최대 ${d.max}명`);
export const hoursText = (d) => (d.all24 ? "24시간" : `${d.open} ~ ${d.close === "00:00" ? "24:00" : d.close}${d.close !== "00:00" && d.close <= d.open ? " (다음 날)" : ""}`);
export const cancelText = (d) => (d.cancel === "custom" ? d.cancelCustom : CANCEL_POLICIES.find((p) => p.id === d.cancel)?.desc || "");
export const amenLabels = (d) => [...(d.amen || []).map((x) => AMEN[x]).filter(Boolean), ...String(d.amenEtc || "").split(",").map((x) => x.trim()).filter(Boolean)].slice(0, 24);

/* 받침에 따라 조사 고르기 */
export function josa(w, a, b) {
  const c = String(w || "").trim().slice(-1).charCodeAt(0);
  if (!(c >= 0xac00 && c <= 0xd7a3)) return b;
  return (c - 0xac00) % 28 ? a : b;
}

/* 소개 초안: 입력한 내용만으로 문장을 만든다 (없는 사실은 넣지 않는다) */
export function draftIntro(d) {
  const where = [d.sido, d.sigungu].filter(Boolean).join(" ");
  const out = [];
  out.push(`${d.name || "우리 공간"}${josa(d.name || "공간", "은", "는")} ${where ? where + "에 있는 " : ""}${d.area ? d.area + " 규모의 " : ""}${d.c3 || "프라이빗 공간"}입니다.`);
  out.push(d.form === "A" ? "문이 닫히는 독립된 방을 예약한 일행끼리만 사용합니다." : "예약한 시간에는 공간 전체를 한 팀만 사용합니다.");
  if (Number(d.max) > 0) out.push(`${Number(d.base) > 1 && Number(d.base) !== Number(d.max) ? `${d.base}명부터 ` : ""}최대 ${d.max}명까지 이용할 수 있어요.`);
  const am = amenLabels(d).slice(0, 6);
  const more = [];
  if (am.length) more.push(`이용 가능한 시설과 조건은 ${am.join(", ")}입니다.`);
  if (d.unit === "hour" && Number(d.minHours) > 0) more.push(`최소 ${d.minHours}시간부터 예약을 받습니다.`);
  if (d.all24) more.push("24시간 운영합니다.");
  return [out.join(" "), more.join(" ")].filter(Boolean).join("\n\n");
}

export function toPublic(id, d, photoIds = []) {
  const addr = [d.addr, d.addrDetail].filter(Boolean).join(", ");
  const u = PRICE_UNITS.find((x) => x.id === d.unit)?.unit || "";
  const info = [
    d.area && ["면적", d.area],
    ["운영 시간", hoursText(d)],
    d.unit === "hour" && Number(d.minHours) > 0 && ["최소 이용", `${d.minHours}시간부터`],
    ["요금", [`평일 ${u} ${wonText(d.weekday)}`, d.weekend && `주말 ${u} ${wonText(d.weekend)}`].filter(Boolean).join(" / ")],
    d.extra && ["인원 추가", `기준 인원 초과 시 1인당 ${wonText(d.extra)}`],
    d.deposit && ["보증금", wonText(d.deposit)],
    d.priceNote && ["요금 안내", d.priceNote],
    d.parking && ["주차", d.parking],
    d.route && ["오시는 길", d.route],
    cancelText(d) && ["취소·환불", cancelText(d)],
  ].filter(Boolean);
  const first = String(d.intro || "").split(/\n/)[0].trim();
  const out = {
    id, n: d.name, s: d.sido, g: d.sigungu || "확인중", kn: d.c3, kc: d.c1,
    q: `${d.name} ${d.addr}`.slice(0, 120),
    desc: first.length > 90 ? first.slice(0, 88) + "…" : first,
    pg: d.form, grade: "A", v: 1, a: addr, host: 1,
    imgs: photoIds.map((p) => `/api/photo/${p}`),
    img: photoIds[0] ? `/api/photo/${photoIds[0]}` : undefined,
    thumb: photoIds[0] ? `/api/photo/${photoIds[0]}?s=t` : undefined,
    intro: d.intro, cap: capText(d), price: priceText(d), amen: amenLabels(d), info,
    tel: d.tel || undefined, naverUrl: cleanUrl(d.naver) || undefined, reserve: cleanUrl(d.reserve) || undefined,
    home: cleanUrl(d.home) || undefined, insta: instaUrl(d.insta) || undefined, kakao: cleanUrl(d.kakao) || undefined,
    // 문의 받는 방법: main = 맨 위 버튼, noReq = 프빗 예약 요청을 받지 않음, sms = 문자 문의 버튼
    main: d.main && d.main !== "pvit" && channelsOf(d).some((c) => c.id === d.main) ? d.main : undefined,
    noReq: d.req === false ? 1 : undefined, sms: d.sms && d.tel ? 1 : undefined,
  };
  for (const k of Object.keys(out)) if (out[k] === undefined || out[k] === "") delete out[k];
  return out;
}

/* 등록된 공간이 사이트 어디에 보이는지: [이름, 경로, 설명] */
export function exposure(pid, d) {
  const out = [["우리 공간 페이지", `/space/${pid}`, "사진·요금·문의 버튼이 있는 페이지예요. 이 주소를 손님에게 보내거나 인스타그램 프로필에 걸어두세요."]];
  const kind = KIND_SLUGS[d.c3] || CAT_SLUGS[d.c1];
  if (kind) out.push([`${KIND_SLUGS[d.c3] ? d.c3 : d.c1} 목록`, `/category/${kind}`, "같은 종류의 공간을 찾는 손님에게 보여요."]);
  if (REGION_SLUGS[d.sido]) out.push([`${d.sido} 지역 목록`, `/region/${REGION_SLUGS[d.sido]}`, "지역으로 찾는 손님에게 보여요."]);
  out.push(["검색 결과", `/search?q=${encodeURIComponent(d.name || "")}`, "이름·동네·종류로 검색하면 나와요."]);
  return out;
}

export const SPACE_STATUS = {
  draft: ["작성 중", "cancel"], review: ["확인 중", "req"], fix: ["보완 요청", "hot"], live: ["노출 중", "ok"], paused: ["노출 중지", "cancel"], rejected: ["입점 불가", "cancel"],
};
export const BOOKING_STATUS = { req: ["확인 필요", "req"], ok: ["확정", "ok"], done: ["이용 완료", "done"], cancel: ["거절·취소", "cancel"] };
