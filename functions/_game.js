/* ------------------------------------------------------------
   포인트 지급 엔진 — 모든 P 는 여기서만 쌓인다
   award(env, uid, action, { ref, pts, meta }) →
     { ok, pts, points, level, levelUp, badges:[새 뱃지], reason }
   ------------------------------------------------------------ */
import { q, kst } from "./_db.js";
import { ACTIONS, BADGES, levelOf } from "../src/content/game.js";

export async function getProfile(env, uid) {
  let p = await q.first(env, "SELECT * FROM profiles WHERE uid=?", uid);
  if (!p) {
    await q.run(env, "INSERT OR IGNORE INTO profiles (uid, points, level, stats, badges, updated) VALUES (?,0,1,'{}','[]',?)", uid, Date.now());
    p = await q.first(env, "SELECT * FROM profiles WHERE uid=?", uid);
  }
  return p;
}
const parse = (s, d) => { try { return JSON.parse(s) ?? d; } catch { return d; } };
export const statsOf = (p) => parse(p?.stats, {});
export const badgesOf = (p) => parse(p?.badges, []);

/* 지급 가능 여부 판단 */
async function allowed(env, uid, action, ref, day) {
  const rule = ACTIONS[action];
  if (!rule) return "unknown";
  if (rule.life) {
    const r = await q.first(env, "SELECT 1 x FROM point_log WHERE uid=? AND action=? LIMIT 1", uid, action);
    if (r) return "done";
  }
  if (rule.once && ref) {
    const r = await q.first(env, "SELECT 1 x FROM point_log WHERE uid=? AND action=? AND ref=? LIMIT 1", uid, action, ref);
    if (r) return "done";
  }
  if (rule.cap) {
    const r = await q.first(env, "SELECT COUNT(*) n FROM point_log WHERE uid=? AND day=? AND action=?", uid, day, action);
    if ((r?.n || 0) >= rule.cap) return "cap";
  }
  return null;
}

/* stats 갱신 규칙 — 지급 여부와 상관없이 세는 것(글 수 등)은 bump 로 따로 처리 */
function applyStats(st, action, meta = {}) {
  const inc = (k, n = 1) => { st[k] = (st[k] || 0) + n; };
  const addSet = (k, v) => { if (v === undefined || v === null || v === "") return; const a = new Set(st[k] || []); a.add(v); st[k] = [...a].slice(0, 40); };
  switch (action) {
    case "view": inc("views"); addSet("cats", meta.c1); addSet("regions", meta.sido); break;
    case "wish": inc("wishes"); break;
    case "guide": inc("guides"); break;
    case "share": inc("shares"); break;
    case "booking": inc("bookings"); break;
    case "quiz": st.quiz = meta.result || 1; break;
    case "worldcup": inc("worldcups"); break;
    case "mission": inc("missions"); break;
    case "profile": st.profile = 1; break;
    case "post": inc("posts"); break;
    case "comment": inc("comments"); break;
    case "review": inc("reviews"); break;
    case "like_got": inc("likes_got"); break;
    default: break;
  }
}

export async function award(env, uid, action, opt = {}) {
  const { ref = null, meta = {} } = opt;
  const now = Date.now();
  const { day, hour } = kst(now);
  const p = await getProfile(env, uid);
  if (p.banned) return { ok: false, reason: "banned" };
  const why = await allowed(env, uid, action, ref, day);
  // 상한에 걸려도 통계(탐험 기록 등)는 남긴다 — once 중복은 제외
  const st = statsOf(p);
  if (why && why !== "cap") return { ok: false, reason: why, pts: 0, points: p.points, level: p.level };
  applyStats(st, action, meta);
  const rule = ACTIONS[action];
  if (why === "cap") {
    // 상한 초과: P 는 없고 통계만. once 규칙이 있는 행동은 중복 집계를 막기 위해 0P 기록을 남긴다
    return commit(env, p, st, rule.once && ref ? [{ action, pts: 0, ref }] : [], { day, hour, now, reason: why });
  }
  const pts = opt.pts ?? rule.pts;
  return commit(env, p, st, [{ action, pts, ref }], { day, hour, now, reason: why });
}

/* 통계만 올리기 (글 수, 받은 공감 등) */
export async function bump(env, uid, key, n = 1) {
  const p = await getProfile(env, uid);
  const st = statsOf(p);
  st[key] = Math.max(0, (st[key] || 0) + n);
  await q.run(env, "UPDATE profiles SET stats=?, updated=? WHERE uid=?", JSON.stringify(st), Date.now(), uid);
  return st;
}

/* 출석 체크: 연속일 계산 + 7일/30일 보너스 */
export async function checkin(env, uid) {
  const now = Date.now();
  const { day, hour } = kst(now);
  const p = await getProfile(env, uid);
  if (p.banned) return { ok: false, reason: "banned" };
  if (p.last_checkin === day) return { ok: false, reason: "done", streak: p.streak, points: p.points, level: p.level };
  const yesterday = kst(now - 86400000).day;
  const streak = p.last_checkin === yesterday ? (p.streak || 0) + 1 : 1;
  const st = statsOf(p);
  st.checkins = (st.checkins || 0) + 1;
  st.best_streak = Math.max(st.best_streak || 0, streak);
  if (hour < 4) st.night = 1;
  const rows = [{ action: "checkin", pts: ACTIONS.checkin.pts, ref: day }];
  if (streak % 30 === 0) rows.push({ action: "streak30", pts: ACTIONS.streak30.pts, ref: day });
  else if (streak % 7 === 0) rows.push({ action: "streak7", pts: ACTIONS.streak7.pts, ref: day });
  await q.run(env, "UPDATE profiles SET streak=?, last_checkin=? WHERE uid=?", streak, day, uid);
  const out = await commit(env, { ...p, streak, last_checkin: day }, st, rows, { day, hour, now });
  return { ...out, streak };
}

async function commit(env, p, st, rows, { day, now, reason }) {
  const gained = rows.reduce((a, r) => a + (r.pts || 0), 0);
  const points = Math.max(0, (p.points || 0) + gained);
  const lv = levelOf(points).lv;
  st.level = lv;
  st.joined = st.joined || (await q.first(env, "SELECT created_at FROM members WHERE id=?", p.uid))?.created_at || now;
  const have = new Set(badgesOf(p));
  const fresh = [];
  for (const b of BADGES) {
    if (!have.has(b.id)) {
      let okk = false;
      try { okk = !!b.test(st); } catch { okk = false; }
      if (okk) { have.add(b.id); fresh.push(b.id); }
    }
  }
  const stmts = rows.map((r) =>
    env.DB.prepare("INSERT INTO point_log (uid, ts, day, action, pts, ref) VALUES (?,?,?,?,?,?)").bind(p.uid, now, day, r.action, r.pts || 0, r.ref ?? null));
  stmts.push(env.DB.prepare("UPDATE profiles SET points=?, level=?, stats=?, badges=?, updated=? WHERE uid=?")
    .bind(points, lv, JSON.stringify(st), JSON.stringify([...have]), now, p.uid));
  await env.DB.batch(stmts);
  return { ok: true, pts: gained, points, level: lv, levelUp: lv > (p.level || 1) ? lv : 0, badges: fresh, reason: reason || null };
}

/* 운영자 조정 (+/-) */
export async function adjust(env, uid, pts, memo) {
  const p = await getProfile(env, uid);
  const st = statsOf(p);
  const { day, hour } = kst();
  return commit(env, p, st, [{ action: "admin", pts: Math.round(pts), ref: String(memo || "").slice(0, 60) }], { day, hour, now: Date.now() });
}

/* 공개 프로필 요약 */
export function publicProfile(m, p) {
  const st = statsOf(p);
  return {
    id: m.id, nickname: m.nickname || "탈퇴한 회원",
    points: p?.points || 0, level: p?.level || 1, streak: p?.streak || 0,
    title: p?.title || null, bio: p?.bio || "", badges: badgesOf(p),
    stats: { posts: st.posts || 0, comments: st.comments || 0, reviews: st.reviews || 0, likes_got: st.likes_got || 0, views: st.views || 0, checkins: st.checkins || 0, best_streak: st.best_streak || 0, bookings: st.bookings || 0 },
    joined: m.created_at,
  };
}
