/* ------------------------------------------------------------
   관리자 API — /api/admin/*
   인증: Cloudflare Pages 환경변수(비밀) ADMIN_PASSWORD 로 로그인 → 12시간 서명 쿠키
   GET  status                     DB·비밀번호 설정 여부, 로그인 여부
   POST login {password} / logout
   GET  overview?from&to           KPI 요약(+이전 기간), 일별 추이, 퍼널, 이번 달 목표 달성
   GET  traffic?from&to            페이지별·진입·유입경로·기기·시간대·요일·지역
   GET  spaces?from&to             공간(지점)별 조회·좋아요·연락 클릭·예약 요청
   GET  content?from&to            가이드·랜딩 조회/체류, 검색어, 결과 없는 검색어
   GET  members?from&to&q&page     회원 통계·목록
   GET  members.csv                회원 전체 CSV (엑셀용)
   GET  submissions?kind&status    입점 신청·예약 요청·문의 목록
   POST submissions/status {id, status}
   GET/POST targets                월간 KPI 목표
   GET  hosts?status&q             입점 신청·호스트 공간 (사진·내용 포함), 핫딜 신청
   POST hosts/decide {id,decision,note}  승인 approve · 보완 fix · 불가 reject · 노출 중지 pause · 재개 resume
   POST hosts/deal {id,status}     핫딜 승인·반려
   GET  badge                      처리할 일 개수
   POST members/resetlink {uid}    비밀번호 재설정 링크 만들기
   GET  engagement?from&to         참여·게임 KPI (DAU/WAU/MAU, 활동별 P, 등급 분포, 코호트)
   GET  realtime                   최근 5분·30분 접속
   GET  locales?from&to            언어별(ko/en/zh/ja) 방문
   GET  community?kind&status      글·댓글·후기·신고 목록
   POST moderate {kind,id,status}  숨김/복구, 신고 처리
   POST points {uid,pts,memo}      포인트 지급·차감
   POST ban {uid,on}               활동 제한
   ------------------------------------------------------------ */
import { sendAlert } from "../../_mail.js";
import {
  ensureSchema, q, json, readJson, sameOrigin, kst, isDay, sha256, safeEqual,
  signToken, verifyToken, getCookie, setCookie, tooManyFails, recordFail, clientKey,
} from "../../_db.js";
import { hostList, hostDecide, hostDeal, hostBadge, resetLink } from "../../_admin3.js";
import { engagement, realtime, locales, communityAdmin, moderate, points, ban } from "../../_admin2.js";

const ADMIN_COOKIE = "pvit_a";
const ADMIN_TTL = 12 * 3600;
const CONTACT = "('naver','google','tel','reserve','home','insta','kakao')";

async function adminTag(env) {
  return (await sha256("pvit-admin|" + env.ADMIN_PASSWORD)).slice(0, 12);
}
async function isAdmin(env, request) {
  if (!env.ADMIN_PASSWORD || !env.DB) return false;
  const payload = await verifyToken(env, getCookie(request, ADMIN_COOKIE));
  return payload === "a" + (await adminTag(env));
}

/* ---------- 기간 ---------- */
function range(url) {
  const today = kst().day;
  let to = url.searchParams.get("to");
  let from = url.searchParams.get("from");
  if (!isDay(to)) to = today;
  if (!isDay(from)) from = addDays(to, -6);
  if (from > to) [from, to] = [to, from];
  if (daysBetween(from, to) > 400) from = addDays(to, -400);
  const len = daysBetween(from, to) + 1;
  return { from, to, len, prevFrom: addDays(from, -len), prevTo: addDays(from, -1) };
}
function addDays(day, n) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}
const msStart = (day) => Date.parse(day + "T00:00:00+09:00");
const msEnd = (day) => Date.parse(day + "T23:59:59.999+09:00");
const DAY_SQL = "strftime('%Y-%m-%d', (created_at + 32400000) / 1000, 'unixepoch')";

/* ---------- KPI 요약 ---------- */
async function summary(env, from, to) {
  const res = await env.DB.batch([
    env.DB.prepare(`SELECT COUNT(DISTINCT vid) uv, COUNT(DISTINCT sid) sessions, COUNT(*) pv,
        COUNT(DISTINCT CASE WHEN newv=1 THEN vid END) newv
      FROM events WHERE type='pageview' AND day BETWEEN ? AND ?`).bind(from, to),
    // 체류시간: 탭 전환으로 나뉜 구간을 (방문, 페이지) 단위로 합친 뒤 평균
    env.DB.prepare(`SELECT AVG(s) dwell FROM (SELECT SUM(value) s FROM events WHERE type='leave' AND day BETWEEN ? AND ?
        GROUP BY sid, path HAVING s >= 1000)`).bind(from, to),
    env.DB.prepare(`SELECT COUNT(*) sessions, SUM(CASE WHEN pv=1 THEN 1 ELSE 0 END) bounced, AVG(dur) dur FROM (
        SELECT sid, SUM(type='pageview') pv, SUM(CASE WHEN type='leave' THEN value ELSE 0 END) dur
        FROM events WHERE day BETWEEN ? AND ? AND sid IS NOT NULL GROUP BY sid HAVING pv > 0)`).bind(from, to),
    env.DB.prepare(`SELECT type, label, COUNT(*) n FROM events WHERE day BETWEEN ? AND ?
        AND type IN ('click','like','unlike','search','booking','host_apply','share') GROUP BY type, label`).bind(from, to),
    env.DB.prepare(`SELECT COUNT(*) n, COUNT(DISTINCT ref) spaces FROM events WHERE type='pageview' AND ptype='space' AND day BETWEEN ? AND ?`).bind(from, to),
    env.DB.prepare(`SELECT COUNT(DISTINCT sid) n FROM events WHERE day BETWEEN ? AND ?
        AND (type='booking' OR (type='click' AND label IN ${CONTACT}))`).bind(from, to),
    env.DB.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN created_at BETWEEN ? AND ? THEN 1 ELSE 0 END) fresh,
        SUM(marketing) marketing FROM members`).bind(msStart(from), msEnd(to)),
    env.DB.prepare(`SELECT kind, COUNT(*) n FROM submissions WHERE day BETWEEN ? AND ? GROUP BY kind`).bind(from, to),
  ]);
  const r = res.map((x) => x.results || []);
  const a = r[0][0] || {}, dw = r[1][0] || {}, ss = r[2][0] || {}, sv = r[4][0] || {}, cv = r[5][0] || {}, mm = r[6][0] || {};
  const ev = {};
  let contactClicks = 0;
  const clicksBy = {};
  for (const row of r[3]) {
    ev[row.type] = (ev[row.type] || 0) + row.n;
    if (row.type === "click") {
      clicksBy[row.label || "other"] = row.n;
      if (["naver", "google", "tel", "sms", "reserve", "home", "insta", "kakao"].includes(row.label)) contactClicks += row.n;
    }
  }
  const subs = Object.fromEntries(r[7].map((x) => [x.kind, x.n]));
  const sessions = ss.sessions || 0;
  return {
    uv: a.uv || 0, sessions: a.sessions || 0, pv: a.pv || 0, newVisitors: a.newv || 0,
    avgDwell: Math.round(dw.dwell || 0),
    avgSession: Math.round(ss.dur || 0),
    bounceRate: sessions ? (ss.bounced || 0) / sessions : 0,
    pagesPerSession: a.sessions ? a.pv / a.sessions : 0,
    spaceViews: sv.n || 0, spacesViewed: sv.spaces || 0,
    contactClicks, clicksBy,
    likes: (ev.like || 0) - (ev.unlike || 0), likeEvents: ev.like || 0,
    searches: ev.search || 0,
    bookingRequests: Math.max(ev.booking || 0, subs.booking || 0),
    convertedSessions: cv.n || 0,
    conversionRate: a.sessions ? (cv.n || 0) / a.sessions : 0,
    hostApplies: Math.max(subs.apply || 0, ev.host_apply || 0),
    inquiries: subs.contact || 0,
    newMembers: mm.fresh || 0, totalMembers: mm.total || 0, marketingMembers: mm.marketing || 0,
  };
}

async function overview(env, url) {
  const R = range(url);
  // 오래된 방문 기록(13개월+) 가끔 정리
  if (Math.random() < 0.05) await q.run(env, "DELETE FROM events WHERE ts < ?", Date.now() - 400 * 86400000);

  const [cur, prev] = await Promise.all([summary(env, R.from, R.to), summary(env, R.prevFrom, R.prevTo)]);
  const t = await env.DB.batch([
    env.DB.prepare(`SELECT day, COUNT(DISTINCT vid) uv, COUNT(*) pv, COUNT(DISTINCT sid) sessions FROM events
        WHERE type='pageview' AND day BETWEEN ? AND ? GROUP BY day`).bind(R.from, R.to),
    env.DB.prepare(`SELECT day, SUM(type='click' AND label IN ${CONTACT}) clicks, SUM(type='booking') bookings,
        SUM(type='like') - SUM(type='unlike') likes, SUM(type='pageview' AND ptype='space') spaceViews
        FROM events WHERE day BETWEEN ? AND ? GROUP BY day`).bind(R.from, R.to),
    env.DB.prepare(`SELECT ${DAY_SQL} day, COUNT(*) n FROM members WHERE created_at BETWEEN ? AND ? GROUP BY day`).bind(msStart(R.from), msEnd(R.to)),
    env.DB.prepare(`SELECT day, COUNT(*) n FROM submissions WHERE kind='apply' AND day BETWEEN ? AND ? GROUP BY day`).bind(R.from, R.to),
    // 퍼널 (방문 세션 기준)
    env.DB.prepare(`SELECT COUNT(DISTINCT sid) n FROM events WHERE type='pageview' AND ptype='space' AND day BETWEEN ? AND ?`).bind(R.from, R.to),
    env.DB.prepare(`SELECT COUNT(DISTINCT sid) n FROM events WHERE type='click' AND label IN ${CONTACT} AND day BETWEEN ? AND ?`).bind(R.from, R.to),
    env.DB.prepare(`SELECT COUNT(DISTINCT sid) n FROM events WHERE type='booking' AND day BETWEEN ? AND ?`).bind(R.from, R.to),
    // 대시보드 미리보기 TOP 5
    env.DB.prepare(`SELECT ref, COUNT(*) n FROM events WHERE type='pageview' AND ptype='space' AND day BETWEEN ? AND ? GROUP BY ref ORDER BY n DESC LIMIT 5`).bind(R.from, R.to),
    env.DB.prepare(`SELECT ref, COUNT(*) n FROM events WHERE type='pageview' AND ptype='guide' AND day BETWEEN ? AND ? GROUP BY ref ORDER BY n DESC LIMIT 5`).bind(R.from, R.to),
    env.DB.prepare(`SELECT label, COUNT(*) n FROM events WHERE type='search' AND day BETWEEN ? AND ? GROUP BY label ORDER BY n DESC LIMIT 5`).bind(R.from, R.to),
  ]);
  const rows = t.map((x) => x.results || []);
  const byDay = {};
  const touch = (d) => (byDay[d] = byDay[d] || { day: d, uv: 0, pv: 0, sessions: 0, clicks: 0, bookings: 0, likes: 0, spaceViews: 0, signups: 0, applies: 0 });
  rows[0].forEach((x) => Object.assign(touch(x.day), { uv: x.uv, pv: x.pv, sessions: x.sessions }));
  rows[1].forEach((x) => Object.assign(touch(x.day), { clicks: x.clicks || 0, bookings: x.bookings || 0, likes: x.likes || 0, spaceViews: x.spaceViews || 0 }));
  rows[2].forEach((x) => (touch(x.day).signups = x.n));
  rows[3].forEach((x) => (touch(x.day).applies = x.n));
  const trend = [];
  for (let d = R.from; d <= R.to; d = addDays(d, 1)) trend.push(byDay[d] || touch(d));

  // 이번 달 목표 달성
  const today = kst().day;
  const monthFrom = today.slice(0, 8) + "01";
  const month = await summary(env, monthFrom, today);
  const tg = await q.first(env, "SELECT v FROM meta WHERE k='kpi_targets'");

  return {
    range: R, current: cur, previous: prev, trend,
    funnel: { sessions: cur.sessions, spaceView: rows[4][0]?.n || 0, contact: rows[5][0]?.n || 0, booking: rows[6][0]?.n || 0 },
    top: { spaces: rows[7], guides: rows[8], searches: rows[9] },
    month: { from: monthFrom, to: today, ...month },
    targets: tg?.v ? JSON.parse(tg.v) : null,
  };
}

/* ---------- 트래픽 ---------- */
async function traffic(env, url) {
  const R = range(url);
  const b = (sql) => env.DB.prepare(sql).bind(R.from, R.to);
  const t = await env.DB.batch([
    b(`SELECT path, ptype, ref, COUNT(*) pv, COUNT(DISTINCT vid) uv FROM events WHERE type='pageview' AND day BETWEEN ? AND ? GROUP BY path ORDER BY pv DESC LIMIT 100`),
    b(`SELECT path, AVG(s) dwell, AVG(sc) scroll, COUNT(*) n FROM (SELECT path, SUM(value) s, MAX(scroll) sc FROM events
        WHERE type='leave' AND day BETWEEN ? AND ? GROUP BY sid, path HAVING s >= 1000) GROUP BY path`),
    env.DB.prepare(`SELECT e.path, COUNT(*) entries, SUM(CASE WHEN s.pv=1 THEN 1 ELSE 0 END) bounces
        FROM events e JOIN (SELECT sid, SUM(type='pageview') pv FROM events WHERE day BETWEEN ? AND ? GROUP BY sid) s ON s.sid = e.sid
        WHERE e.type='pageview' AND e.value=1 AND e.day BETWEEN ? AND ? GROUP BY e.path ORDER BY entries DESC LIMIT 30`).bind(R.from, R.to, R.from, R.to),
    b(`SELECT COALESCE(src,'direct') k, COUNT(*) n FROM events WHERE type='pageview' AND value=1 AND day BETWEEN ? AND ? GROUP BY k ORDER BY n DESC`),
    b(`SELECT label k, COUNT(*) n FROM events WHERE type='pageview' AND value=1 AND label IS NOT NULL AND label != '' AND day BETWEEN ? AND ? GROUP BY label ORDER BY n DESC LIMIT 20`),
    b(`SELECT device k, COUNT(*) n FROM events WHERE type='pageview' AND value=1 AND day BETWEEN ? AND ? GROUP BY device ORDER BY n DESC`),
    b(`SELECT hour k, COUNT(*) n FROM events WHERE type='pageview' AND day BETWEEN ? AND ? GROUP BY hour`),
    b(`SELECT CAST(strftime('%w', day) AS INTEGER) k, COUNT(*) n FROM events WHERE type='pageview' AND day BETWEEN ? AND ? GROUP BY k`),
    b(`SELECT COALESCE(region,'알 수 없음') k, COUNT(*) n FROM events WHERE type='pageview' AND value=1 AND day BETWEEN ? AND ? GROUP BY k ORDER BY n DESC LIMIT 20`),
    b(`SELECT COUNT(DISTINCT vid) uv, COUNT(DISTINCT CASE WHEN newv=1 THEN vid END) fresh FROM events WHERE type='pageview' AND day BETWEEN ? AND ?`),
    b(`SELECT COUNT(DISTINCT CASE WHEN uid IS NOT NULL THEN vid END) members, COUNT(DISTINCT vid) all_v FROM events WHERE type='pageview' AND day BETWEEN ? AND ?`),
  ]);
  const r = t.map((x) => x.results || []);
  const dwell = Object.fromEntries(r[1].map((x) => [x.path, x]));
  return {
    range: R,
    pages: r[0].map((p) => ({ ...p, dwell: Math.round(dwell[p.path]?.dwell || 0), scroll: Math.round(dwell[p.path]?.scroll || 0) })),
    entries: r[2], sources: r[3], referrers: r[4], devices: r[5], hours: r[6], weekdays: r[7], regions: r[8],
    visitors: { uv: r[9][0]?.uv || 0, fresh: r[9][0]?.fresh || 0, memberVisitors: r[10][0]?.members || 0 },
  };
}

/* ---------- 공간(지점) 성과 ---------- */
async function spaces(env, url) {
  const R = range(url);
  const t = await env.DB.batch([
    env.DB.prepare(`SELECT ref,
        SUM(type='pageview') views,
        COUNT(DISTINCT CASE WHEN type='pageview' THEN vid END) uv,
        SUM(type='like') likes, SUM(type='unlike') unlikes,
        SUM(type='click' AND label='naver') naver, SUM(type='click' AND label='google') google,
        SUM(type='click' AND label='tel') tel, SUM(type='click' AND label='reserve') reserve,
        SUM(type='click' AND label IN ('home','insta','kakao')) web,
        SUM(type='booking') bookings
      FROM events
      WHERE day BETWEEN ? AND ? AND ref IS NOT NULL AND ref != ''
        AND ((type='pageview' AND ptype='space') OR type IN ('like','unlike','click','booking'))
      GROUP BY ref`).bind(R.from, R.to),
    env.DB.prepare(`SELECT ref, SUM(type='like') - SUM(type='unlike') net FROM events WHERE type IN ('like','unlike') GROUP BY ref HAVING net > 0`),
    // 공간별 전환율: 상세 페이지를 본 방문 중 같은 방문에서 연락 클릭·예약 요청까지 간 비율 (100%를 넘지 않음)
    env.DB.prepare(`SELECT v.ref, COUNT(*) viewSessions, SUM(a.sid IS NOT NULL) convSessions
      FROM (SELECT DISTINCT ref, sid FROM events WHERE type='pageview' AND ptype='space' AND day BETWEEN ? AND ?) v
      LEFT JOIN (SELECT DISTINCT ref, sid FROM events WHERE day BETWEEN ? AND ? AND ((type='click' AND label IN ${CONTACT}) OR type='booking')) a
        ON a.ref = v.ref AND a.sid = v.sid
      GROUP BY v.ref`).bind(R.from, R.to, R.from, R.to),
  ]);
  const total = Object.fromEntries((t[1].results || []).map((x) => [x.ref, x.net]));
  const conv = Object.fromEntries((t[2].results || []).map((x) => [x.ref, x]));
  return {
    range: R,
    rows: (t[0].results || []).map((x) => ({
      ...x,
      likesTotal: total[x.ref] || 0,
      viewSessions: conv[x.ref]?.viewSessions || 0,
      convSessions: conv[x.ref]?.convSessions || 0,
    })),
    likesTotal: total,
  };
}

/* ---------- 콘텐츠·검색 ---------- */
async function content(env, url) {
  const R = range(url);
  const b = (sql) => env.DB.prepare(sql).bind(R.from, R.to);
  const t = await env.DB.batch([
    b(`SELECT ref, COUNT(*) pv, COUNT(DISTINCT vid) uv FROM events WHERE type='pageview' AND ptype='guide' AND day BETWEEN ? AND ? GROUP BY ref ORDER BY pv DESC`),
    b(`SELECT ref, AVG(s) dwell, AVG(sc) scroll, SUM(sc >= 90) done, COUNT(*) n FROM (SELECT ref, SUM(value) s, MAX(scroll) sc FROM events
        WHERE type='leave' AND ptype='guide' AND day BETWEEN ? AND ? GROUP BY sid, ref HAVING s >= 1000) GROUP BY ref`),
    b(`SELECT ptype, ref, COUNT(*) pv, COUNT(DISTINCT vid) uv FROM events WHERE type='pageview'
        AND ptype IN ('category','region','post','guides','hotdeal','host','host_guide','about','faq','community') AND day BETWEEN ? AND ?
        GROUP BY ptype, ref ORDER BY pv DESC LIMIT 80`),
    b(`SELECT label q, COUNT(*) n, AVG(value) results, SUM(value = 0) zero FROM events WHERE type='search' AND label IS NOT NULL AND label != '' AND day BETWEEN ? AND ? GROUP BY label ORDER BY n DESC LIMIT 50`),
    b(`SELECT label q, COUNT(*) n FROM events WHERE type='search' AND value = 0 AND label IS NOT NULL AND label != '' AND day BETWEEN ? AND ? GROUP BY label ORDER BY n DESC LIMIT 30`),
  ]);
  const r = t.map((x) => x.results || []);
  const lv = Object.fromEntries(r[1].map((x) => [x.ref, x]));
  return {
    range: R,
    guides: r[0].map((g) => ({ ...g, dwell: Math.round(lv[g.ref]?.dwell || 0), scroll: Math.round(lv[g.ref]?.scroll || 0), readRate: lv[g.ref]?.n ? lv[g.ref].done / lv[g.ref].n : 0 })),
    landings: r[2], searches: r[3], zeroSearches: r[4],
  };
}

/* ---------- 회원 ---------- */
async function members(env, url) {
  const R = range(url);
  const term = (url.searchParams.get("q") || "").trim().slice(0, 60);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const size = 50;
  const where = term ? "WHERE email LIKE ? OR nickname LIKE ?" : "";
  const args = term ? [`%${term}%`, `%${term}%`] : [];
  const monthAgo = Date.now() - 30 * 86400000;
  const t = await env.DB.batch([
    env.DB.prepare(`SELECT COUNT(*) total, SUM(marketing) marketing, SUM(last_login >= ?) active30,
        SUM(CASE WHEN created_at BETWEEN ? AND ? THEN 1 ELSE 0 END) fresh FROM members`).bind(monthAgo, msStart(R.from), msEnd(R.to)),
    env.DB.prepare(`SELECT ${DAY_SQL} day, COUNT(*) n FROM members WHERE created_at BETWEEN ? AND ? GROUP BY day`).bind(msStart(R.from), msEnd(R.to)),
    env.DB.prepare(`SELECT COALESCE(NULLIF(region,''),'미선택') k, COUNT(*) n FROM members GROUP BY k ORDER BY n DESC`),
    env.DB.prepare(`SELECT COUNT(*) n FROM members ${where}`).bind(...args),
    env.DB.prepare(`SELECT id, email, nickname, region, interests, marketing, created_at, last_login, logins, src FROM members ${where} ORDER BY created_at DESC LIMIT ${size} OFFSET ${(page - 1) * size}`).bind(...args),
  ]);
  const r = t.map((x) => x.results || []);
  const list = r[4];
  // 목록에 보이는 회원의 활동량 (방문 수·찜·연락 클릭)
  let activity = {};
  if (list.length) {
    const ids = list.map((m) => m.id);
    const act = await q.all(env, `SELECT uid, COUNT(DISTINCT sid) visits, SUM(type='pageview') pv, SUM(type='like') - SUM(type='unlike') likes,
        SUM(type='click' AND label IN ${CONTACT}) clicks FROM events WHERE uid IN (${ids.map(() => "?").join(",")}) GROUP BY uid`, ...ids);
    activity = Object.fromEntries(act.map((a) => [a.uid, a]));
  }
  const days = [];
  const sByDay = Object.fromEntries(r[1].map((x) => [x.day, x.n]));
  for (let d = R.from; d <= R.to; d = addDays(d, 1)) days.push({ day: d, signups: sByDay[d] || 0 });
  return {
    range: R, stats: r[0][0] || {}, trend: days, regions: r[2],
    total: r[3][0]?.n || 0, page, size,
    list: list.map((m) => ({ ...m, ...(activity[m.id] || { visits: 0, pv: 0, likes: 0, clicks: 0 }) })),
  };
}

async function membersCsv(env) {
  const rows = await q.all(env, "SELECT id, email, nickname, region, interests, marketing, created_at, last_login, logins, src FROM members ORDER BY created_at DESC LIMIT 50000");
  const fmt = (ms) => (ms ? new Date(ms + 9 * 3600000).toISOString().replace("T", " ").slice(0, 16) : "");
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = ["회원번호", "이메일", "닉네임", "관심 지역", "관심사", "마케팅 수신 동의", "가입일시(KST)", "최근 로그인(KST)", "로그인 횟수", "가입 경로"];
  const body = rows.map((m) => [m.id, m.email, m.nickname, m.region, m.interests, m.marketing ? "동의" : "미동의", fmt(m.created_at), fmt(m.last_login), m.logins, m.src].map(esc).join(","));
  const csv = "﻿" + [head.map(esc).join(","), ...body].join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pvit-members-${kst().day}.csv"`, "Cache-Control": "no-store" },
  });
}

/* ---------- 접수 ---------- */
async function submissions(env, url) {
  const kind = url.searchParams.get("kind") || "";
  const status = url.searchParams.get("status") || "";
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const conds = [], args = [];
  if (kind) { conds.push("kind=?"); args.push(kind); }
  if (status) { conds.push("status=?"); args.push(status); }
  const where = conds.length ? "WHERE " + conds.join(" AND ") : "";
  const t = await env.DB.batch([
    env.DB.prepare("SELECT kind, status, COUNT(*) n FROM submissions GROUP BY kind, status"),
    env.DB.prepare(`SELECT COUNT(*) n FROM submissions ${where}`).bind(...args),
    env.DB.prepare(`SELECT * FROM submissions ${where} ORDER BY created_at DESC LIMIT 50 OFFSET ${(page - 1) * 50}`).bind(...args),
  ]);
  const r = t.map((x) => x.results || []);
  return {
    counts: r[0], total: r[1][0]?.n || 0, page,
    list: r[2].map((x) => { let p = {}; try { p = JSON.parse(x.payload); } catch { /* noop */ } return { ...x, payload: p }; }),
  };
}

/* ---------- 라우터 ---------- */
export async function onRequest({ request, env, params, waitUntil }) {
  const url = new URL(request.url);
  const action = (params.path || []).join("/");

  if (action === "status") {
    const authed = await isAdmin(env, request).catch(() => false);
    return json({ ok: true, db: !!env.DB, password: !!env.ADMIN_PASSWORD, authed });
  }
  if (!env.DB) return json({ ok: false, error: "데이터베이스(D1)가 연결되지 않았습니다", code: "no-db" }, 503);
  if (!env.ADMIN_PASSWORD) return json({ ok: false, error: "관리자 비밀번호(ADMIN_PASSWORD)가 설정되지 않았습니다", code: "no-password" }, 503);
  await ensureSchema(env);

  if (action === "login" && request.method === "POST") {
    if (!sameOrigin(request)) return json({ ok: false, error: "잘못된 요청 출처" }, 403);
    const key = await clientKey(request, "admin");
    if (await tooManyFails(env, key)) return json({ ok: false, error: "시도가 많아요. 15분 뒤 다시 시도해 주세요." }, 429);
    const b = (await readJson(request)) || {};
    if (!(await safeEqual(String(b.password || ""), env.ADMIN_PASSWORD))) {
      await recordFail(env, key);
      return json({ ok: false, error: "비밀번호가 맞지 않아요" }, 401);
    }
    const token = await signToken(env, "a" + (await adminTag(env)), ADMIN_TTL);
    return json({ ok: true }, 200, { "Set-Cookie": setCookie(request, ADMIN_COOKIE, token, ADMIN_TTL) });
  }
  if (action === "logout") {
    return json({ ok: true }, 200, { "Set-Cookie": setCookie(request, ADMIN_COOKIE, "", 0) });
  }

  if (!(await isAdmin(env, request))) return json({ ok: false, error: "관리자 로그인이 필요합니다", code: "auth" }, 401);

  try {
    if (request.method === "GET") {
      if (action === "overview") return json({ ok: true, ...(await overview(env, url)) });
      if (action === "traffic") return json({ ok: true, ...(await traffic(env, url)) });
      if (action === "spaces") return json({ ok: true, ...(await spaces(env, url)) });
      if (action === "content") return json({ ok: true, ...(await content(env, url)) });
      if (action === "members") return json({ ok: true, ...(await members(env, url)) });
      if (action === "members.csv") return membersCsv(env);
      if (action === "submissions") return json({ ok: true, ...(await submissions(env, url)) });
      if (action === "hosts") return json({ ok: true, ...(await hostList(env, url)) });
      if (action === "badge") return json({ ok: true, ...(await hostBadge(env)) });
      if (action === "engagement") return json({ ok: true, ...(await engagement(env, url)) });
      if (action === "realtime") return json({ ok: true, ...(await realtime(env)) });
      if (action === "locales") return json({ ok: true, ...(await locales(env, url)) });
      if (action === "community") return json({ ok: true, ...(await communityAdmin(env, url)) });
      if (action === "targets") {
        const r = await q.first(env, "SELECT v FROM meta WHERE k='kpi_targets'");
        return json({ ok: true, targets: r?.v ? JSON.parse(r.v) : null });
      }
    }
    if (request.method === "POST") {
      if (!sameOrigin(request)) return json({ ok: false, error: "잘못된 요청 출처" }, 403);
      const b = (await readJson(request)) || {};
      if (action === "submissions/status") {
        if (!["new", "checking", "done", "hold"].includes(b.status)) return json({ ok: false, error: "상태값 오류" }, 400);
        await q.run(env, "UPDATE submissions SET status=? WHERE id=?", b.status, String(b.id || ""));
        return json({ ok: true });
      }
      if (action === "alert/test") {
        const r = await sendAlert(env, { subject: "[프빗] 알림 테스트", text: "이 메일이 보이면 알림이 정상입니다.\n\n예약 요청, 입점 신청, 문의가 들어오면 이 주소로 알려드려요.", button: { label: "관리자 화면 열기", url: "https://pvit.kr/admin" } });
        return json(r ? { ok: r.sent > 0, ...r, error: r.sent ? undefined : "알림을 보내지 못했어요" } : { ok: false, error: "알림 메일이 아직 연결되지 않았어요" });
      }
      if (action === "hosts/decide") return json(await hostDecide(env, b, waitUntil));
      if (action === "hosts/deal") return json(await hostDeal(env, b));
      if (action === "members/resetlink") return json(await resetLink(env, b));
      if (action === "moderate") return json(await moderate(env, b));
      if (action === "points") return json(await points(env, b));
      if (action === "ban") return json(await ban(env, b));
      if (action === "targets") {
        const keys = ["uv", "signups", "contactClicks", "bookingRequests", "hostApplies", "conversionRate"];
        const t = {};
        for (const k of keys) { const v = Number(b[k]); if (isFinite(v) && v > 0) t[k] = v; }
        await q.run(env, "INSERT OR REPLACE INTO meta (k, v) VALUES ('kpi_targets', ?)", JSON.stringify(t));
        return json({ ok: true, targets: t });
      }
    }
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "집계 중 오류: " + (e.message || e) }, 500);
  }
  return json({ ok: false, error: "알 수 없는 요청" }, 404);
}
