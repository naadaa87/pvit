/* ------------------------------------------------------------
   방문·행동 수집기 (자체 KPI 용)
   - 익명 방문자 번호(vid)는 이 브라우저에만 저장, 30분 무활동이면 새 방문(sid)
   - 체류시간은 '화면이 실제로 보이는 동안'만 잰다 (다른 탭에 가 있으면 멈춤)
   - 몇 초마다 묶어서 /api/track 으로 보내고, 페이지를 떠날 때는 sendBeacon 으로 보낸다
   - 수집하지 않는 것: 이름·연락처·입력 내용(검색어 제외), IP
   - 운영자 브라우저 제외: 주소 뒤에 ?pv_off=1 (해제 ?pv_on=1), 관리자 로그인 시 자동 제외
   ------------------------------------------------------------ */

const isBrowser = typeof window !== "undefined";
const ENDPOINT = "/api/track";
const SESSION_GAP = 30 * 60 * 1000;
const K = { vid: "pvit:vid", ses: "pvit:ses", off: "pvit:notrack" };

let queue = [];
let current = null; // { path, ptype, ref, shownAt, visibleMs, maxScroll }
let started = false;
let session = null; // { sid, src, last, entryDone }
let newVisitor = false;

function ls(key, val) {
  try {
    if (val === undefined) return window.localStorage.getItem(key);
    if (val === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, val);
  } catch { /* 사생활 보호 모드 */ }
  return null;
}
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function isOptedOut() {
  return !isBrowser || ls(K.off) === "1";
}
export function setOptOut(on) {
  ls(K.off, on ? "1" : null);
}

/* 경로 → 페이지 유형·대상 */
export function classify(pathname) {
  const p = pathname.split("?")[0];
  let seg = p.split("/").filter(Boolean);
  if (["en", "zh", "ja"].includes(seg[0])) seg = seg.slice(1); // 다국어 페이지는 같은 분류로 (언어는 주소 앞부분으로 집계)
  const [a, b] = seg;
  if (!a) return { ptype: "home" };
  if (a === "admin") return null; // 관리자 화면은 수집하지 않음
  if (a === "search") return { ptype: "search" };
  if (a === "space" && b) return { ptype: "space", ref: b };
  if (a === "category" && b) return { ptype: "category", ref: b };
  if (a === "region" && b) return { ptype: "region", ref: b };
  if (a === "guide") return b ? { ptype: "guide", ref: b } : { ptype: "guides" };
  if (a === "community") {
    if (b === "write") return { ptype: "write" };
    if (b === "post") return { ptype: "post", ref: "u" + seg[2] };
    return b ? { ptype: "post", ref: b } : { ptype: "community" };
  }
  if (a === "play") return { ptype: "play", ref: b };
  if (a === "ranking" || a === "badges") return { ptype: "ranking", ref: a };
  if (a === "u") return { ptype: "profile", ref: b };
  if (["standard", "glossary", "data"].includes(a)) return { ptype: "reference", ref: a };
  if (a === "host") return { ptype: { apply: "host_apply", center: "host_center", guide: "host_guide" }[b] || "host" };
  if (a === "hotdeal") return { ptype: "hotdeal" };
  if (a === "about") return { ptype: "about" };
  if (a === "faq") return { ptype: "faq" };
  if (a === "terms" || a === "privacy") return { ptype: "legal" };
  if (["login", "signup", "mypage"].includes(a)) return { ptype: "account" };
  return { ptype: "other" };
}

/* 유입 경로 분류 */
function sourceOf() {
  try {
    const u = new URL(window.location.href);
    const utm = u.searchParams.get("utm_source");
    if (utm) return { src: utm.toLowerCase().slice(0, 30), host: "" };
    const ua = navigator.userAgent || "";
    if (/KAKAOTALK/i.test(ua) && !document.referrer) return { src: "kakao", host: "" };
    if (/Instagram/i.test(ua) && !document.referrer) return { src: "instagram", host: "" };
    if (!document.referrer) return { src: "direct", host: "" };
    const host = new URL(document.referrer).hostname.replace(/^www\./, "");
    if (host === window.location.hostname.replace(/^www\./, "")) return { src: "direct", host: "" };
    const rules = [
      [/(chatgpt\.com|chat\.openai\.com)$/, "chatgpt"], [/perplexity\.ai$/, "perplexity"], [/claude\.ai$/, "claude"],
      [/gemini\.google\.com$/, "gemini"], [/copilot\.microsoft\.com$/, "copilot"], [/(wrtn\.ai|clova-x\.naver\.com|cue\.search\.naver\.com)$/, "ai_kr"],
      [/naver\.(com|me)$|naver\.net$/, "naver"], [/google\./, "google"], [/(daum\.net|kakao\.com)$/, "kakao"],
      [/instagram\.com$/, "instagram"], [/(facebook\.com|fb\.com)$/, "facebook"], [/(youtube\.com|youtu\.be)$/, "youtube"],
      [/bing\.com$/, "bing"], [/(threads\.net|x\.com|twitter\.com|t\.co)$/, "sns"], [/choisijun\.com$/, "choisijun"],
    ];
    for (const [re, name] of rules) if (re.test(host)) return { src: name, host };
    return { src: "other", host };
  } catch {
    return { src: "direct", host: "" };
  }
}

function device() {
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  if (/Mobi|iPhone|Android/i.test(ua) || window.innerWidth < 640) return "mobile";
  return "desktop";
}

function ids() {
  let vid = ls(K.vid);
  if (!vid) { vid = rid(); ls(K.vid, vid); newVisitor = true; }
  const now = Date.now();
  let s = null;
  try { s = JSON.parse(ls(K.ses) || "null"); } catch { s = null; }
  if (!s || now - s.last > SESSION_GAP) {
    const { src, host } = sourceOf();
    s = { sid: rid(), src, host, last: now, entryDone: false };
  }
  s.last = now;
  ls(K.ses, JSON.stringify(s));
  session = s;
  return { vid, sid: s.sid, src: s.src };
}

function push(type, extra = {}) {
  if (isOptedOut()) return;
  const page = current || {};
  queue.push({
    t: Date.now(), type,
    path: extra.path ?? page.path, ptype: extra.ptype ?? page.ptype, ref: extra.ref ?? page.ref,
    label: extra.label, value: extra.value, scroll: extra.scroll, newv: extra.newv,
  });
  if (queue.length >= 20) flush();
}

function flush(useBeacon = false) {
  if (!queue.length || isOptedOut()) { queue = []; return; }
  const { vid, sid, src } = ids();
  const body = JSON.stringify({ vid, sid, src, device: device(), now: Date.now(), events: queue.splice(0, 40) });
  try {
    if (useBeacon && navigator.sendBeacon) {
      navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }));
    } else {
      fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch { /* 네트워크 오류는 무시 */ }
}

function visibleMs() {
  if (!current) return 0;
  return current.visibleMs + (current.shownAt ? Date.now() - current.shownAt : 0);
}

function closePage(useBeacon) {
  if (!current) return;
  const ms = visibleMs();
  if (ms >= 500) push("leave", { value: Math.round(ms), scroll: Math.round(current.maxScroll) });
  current = null;
  flush(useBeacon);
}

function onScroll() {
  if (!current) return;
  const h = document.documentElement;
  const max = Math.max(h.scrollHeight - window.innerHeight, 1);
  const pct = Math.min(100, ((window.scrollY || h.scrollTop) / max) * 100);
  if (h.scrollHeight <= window.innerHeight + 4) current.maxScroll = 100;
  else if (pct > current.maxScroll) current.maxScroll = pct;
}

function start() {
  if (started || !isBrowser) return;
  started = true;
  const u = new URL(window.location.href);
  if (u.searchParams.get("pv_off") === "1") setOptOut(true);
  if (u.searchParams.get("pv_on") === "1") setOptOut(false);

  document.addEventListener("visibilitychange", () => {
    if (!current) return;
    if (document.visibilityState === "hidden") {
      current.visibleMs += current.shownAt ? Date.now() - current.shownAt : 0;
      current.shownAt = null;
      // 탭을 닫을 수도 있으니 지금까지의 체류를 확정해 보낸다
      const ms = current.visibleMs;
      if (ms >= 500) push("leave", { value: Math.round(ms), scroll: Math.round(current.maxScroll) });
      current.visibleMs = 0;
      flush(true);
    } else {
      current.shownAt = Date.now();
    }
  });
  window.addEventListener("pagehide", () => closePage(true));
  window.addEventListener("scroll", onScroll, { passive: true });
  setInterval(() => flush(false), 5000);
}

/* 라우트가 바뀔 때마다 호출 */
export function trackPage(pathname) {
  if (!isBrowser) return;
  start();
  const info = classify(pathname);
  if (current && current.path === pathname) return;
  closePage(false);
  if (!info || isOptedOut()) return;
  ids();
  current = { path: pathname, ptype: info.ptype, ref: info.ref, shownAt: document.visibilityState === "hidden" ? null : Date.now(), visibleMs: 0, maxScroll: 0 };
  const entry = !session.entryDone;
  push("pageview", {
    value: entry ? 1 : 0,
    label: entry ? session.host || "" : undefined,
    newv: entry && newVisitor ? 1 : 0,
  });
  if (entry) { session.entryDone = true; ls(K.ses, JSON.stringify(session)); }
  newVisitor = false;
  setTimeout(onScroll, 800);
}

/* 행동 이벤트 */
export function track(type, extra = {}) {
  if (!isBrowser) return;
  start();
  push(type, extra);
}

/* 공간 연락 버튼 클릭 (naver·google·tel·reserve·home·insta·kakao) */
export function trackClick(kind, spaceId) {
  track("click", { label: kind, ref: spaceId });
  flush(true); // 외부 링크로 바로 이동하므로 즉시 전송
}
