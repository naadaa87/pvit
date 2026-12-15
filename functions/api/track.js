/* POST /api/track — 방문·행동 이벤트 수집 (브라우저에서 몇 초마다 묶어서 보냄)
   저장하지 않는 것: IP, 이름·연락처, 입력 내용(검색어 제외), 쿠키 원문
   검색엔진·미리보기 봇은 걸러낸다 */
import { ensureSchema, q, json, kst, currentMember } from "../_db.js";

const TYPES = new Set(["pageview", "leave", "click", "like", "unlike", "search", "booking", "host_apply", "signup", "share", "checkin", "post", "review", "play", "lang"]);
const PTYPES = new Set(["home", "search", "space", "category", "region", "guides", "guide", "community", "post", "host", "host_apply", "host_center", "host_guide", "hotdeal", "about", "faq", "legal", "account", "write", "play", "ranking", "profile", "reference", "other"]);
const BOT = /(bot|crawler|spider|slurp|headless|lighthouse|pingdom|yeti|daumoa|facebookexternalhit|kakaotalk-scrap|preview|python-requests|curl\/|wget)/i;
const s = (v, n) => (typeof v === "string" ? v.slice(0, n) : null);
const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);

/* 접속 지역(시·도 수준) — Cloudflare 가 붙여주는 값만 사용, IP 는 저장하지 않음 */
function regionOf(request) {
  const cf = request.cf || {};
  if (!cf.country) return null;
  if (cf.country !== "KR") return cf.country;
  return (cf.region || "KR").slice(0, 40);
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB) return json({ ok: false, reason: "no-db" }, 200);
  const ua = request.headers.get("User-Agent") || "";
  if (BOT.test(ua)) return json({ ok: true, skipped: "bot" });

  let body;
  try { body = await request.json(); } catch { return json({ ok: false }, 400); }
  if (!body || !Array.isArray(body.events)) return json({ ok: false }, 400);

  const vid = s(body.vid, 40), sid = s(body.sid, 40);
  if (!vid || !sid) return json({ ok: false }, 400);
  const device = ["mobile", "tablet", "desktop"].includes(body.device) ? body.device : "desktop";
  const src = s(body.src, 40);
  const region = regionOf(request);

  // 페이지를 떠날 때 보내는 요청은 브라우저가 응답을 기다리지 않고 연결을 끊는다.
  // 그래서 바로 응답하고, DB 저장은 waitUntil 로 끝까지 마치게 한다 (끊겨도 취소되지 않음).
  const now = Date.now();
  const work = save(request, env, body, { vid, sid, device, src, region, now });
  if (typeof waitUntil === "function") waitUntil(work.catch((e) => console.error("track 저장 실패", e)));
  else await work;
  return json({ ok: true }, 202);
}

async function save(request, env, body, { vid, sid, device, src, region, now }) {
  await ensureSchema(env);
  const member = await currentMember(env, request).catch(() => null);
  const uid = member?.id || null;
  const clientNow = num(body.now) || now;
  const rows = [];
  for (const e of body.events.slice(0, 40)) {
    if (!e || !TYPES.has(e.type)) continue;
    // 브라우저 시계가 틀려도 '보낸 시점 기준 몇 초 전' 만 반영 (최대 30분)
    const age = Math.min(Math.max(clientNow - (num(e.t) || clientNow), 0), 30 * 60 * 1000);
    const ts = now - age;
    const { day, hour } = kst(ts);
    const ptype = PTYPES.has(e.ptype) ? e.ptype : "other";
    let value = num(e.value);
    if (e.type === "leave" && value !== null) value = Math.min(Math.max(value, 0), 60 * 60 * 1000); // 체류 최대 1시간
    rows.push(env.DB.prepare(
      "INSERT INTO events (ts, day, hour, vid, sid, uid, type, path, ptype, ref, label, value, scroll, device, src, region, newv) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    ).bind(
      ts, day, hour, vid, sid, uid, e.type,
      s(e.path, 200), ptype, s(e.ref, 80), s(e.label, 120), value,
      num(e.scroll) !== null ? Math.round(Math.min(Math.max(e.scroll, 0), 100)) : null,
      device, src, region, e.newv ? 1 : 0
    ));
  }
  if (rows.length) await env.DB.batch(rows);
  return rows.length;
}

export const onRequestGet = () => json({ ok: true, hint: "POST events here" });
