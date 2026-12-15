/* ------------------------------------------------------------
   관리자 API 확장 — 참여·게임 KPI, 커뮤니티 관리, 포인트·회원 제재, 실시간, 언어별 방문
   admin/[[path]].js 에서 불러 쓴다
   ------------------------------------------------------------ */
import { q, kst, isDay, cleanText } from "./_db.js";
import { adjust, getProfile } from "./_game.js";

function addDays(day, n) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function rangeOf(url) {
  const today = kst().day;
  let to = url.searchParams.get("to"), from = url.searchParams.get("from");
  if (!isDay(to)) to = today;
  if (!isDay(from)) from = addDays(to, -6);
  if (from > to) [from, to] = [to, from];
  return { from, to };
}

/* ── 참여·게임 KPI ── */
export async function engagement(env, url) {
  const { from, to } = rangeOf(url);
  const today = kst().day;
  const d7 = addDays(today, -6), d30 = addDays(today, -29);
  const B = (sql, ...a) => env.DB.prepare(sql).bind(...a);
  const t = await env.DB.batch([
    // 0 활성 방문자 (DAU/WAU/MAU, 방문자 기준)
    B(`SELECT COUNT(DISTINCT CASE WHEN day=? THEN vid END) dau, COUNT(DISTINCT CASE WHEN day>=? THEN vid END) wau, COUNT(DISTINCT vid) mau
       FROM events WHERE type='pageview' AND day>=?`, today, d7, d30),
    // 1 활동 회원 (포인트 기록 기준)
    B(`SELECT COUNT(DISTINCT CASE WHEN day=? THEN uid END) dau, COUNT(DISTINCT CASE WHEN day>=? THEN uid END) wau, COUNT(DISTINCT uid) mau
       FROM point_log WHERE day>=?`, today, d7, d30),
    // 2 일별 참여 추이
    B(`SELECT day, COUNT(DISTINCT uid) users,
        SUM(action='checkin') checkins, SUM(action='post') posts, SUM(action='comment') comments, SUM(action='review') reviews,
        SUM(CASE WHEN pts>0 THEN pts ELSE 0 END) pts
       FROM point_log WHERE day BETWEEN ? AND ? GROUP BY day ORDER BY day`, from, to),
    // 3 활동별 포인트
    B(`SELECT action, COUNT(*) n, SUM(pts) pts, COUNT(DISTINCT uid) users FROM point_log WHERE day BETWEEN ? AND ? GROUP BY action ORDER BY pts DESC`, from, to),
    // 4 등급 분포
    B(`SELECT level, COUNT(*) n FROM profiles WHERE banned=0 GROUP BY level ORDER BY level`),
    // 5 포인트 상위 회원
    B(`SELECT p.uid, m.nickname, m.email, p.points, p.level, p.streak, p.banned FROM profiles p LEFT JOIN members m ON m.id=p.uid ORDER BY p.points DESC LIMIT 20`),
    // 6 커뮤니티 일별
    B(`SELECT day, COUNT(*) n FROM posts WHERE day BETWEEN ? AND ? GROUP BY day`, from, to),
    B(`SELECT day, COUNT(*) n FROM comments WHERE day BETWEEN ? AND ? GROUP BY day`, from, to),
    B(`SELECT day, COUNT(*) n, AVG(rating) avg FROM reviews WHERE day BETWEEN ? AND ? GROUP BY day`, from, to),
    // 9 기간 합계
    B(`SELECT (SELECT COUNT(*) FROM posts WHERE day BETWEEN ?1 AND ?2) posts,
              (SELECT COUNT(*) FROM comments WHERE day BETWEEN ?1 AND ?2) comments,
              (SELECT COUNT(*) FROM reviews WHERE day BETWEEN ?1 AND ?2) reviews,
              (SELECT AVG(rating) FROM reviews WHERE day BETWEEN ?1 AND ?2) rating,
              (SELECT COUNT(*) FROM reactions WHERE created BETWEEN ?3 AND ?4) reactions,
              (SELECT COUNT(*) FROM reports WHERE status='open') openReports,
              (SELECT COUNT(*) FROM profiles) profiles,
              (SELECT SUM(points) FROM profiles) totalPoints`,
      from, to, Date.parse(from + "T00:00:00+09:00"), Date.parse(to + "T23:59:59+09:00")),
    // 10 가입 주차별 재방문 (코호트: 가입 주 → 이후 1~4주 활동 비율)
    B(`SELECT strftime('%Y-%W', (m.created_at + 32400000)/1000, 'unixepoch') wk, COUNT(DISTINCT m.id) n,
        COUNT(DISTINCT CASE WHEN l.ts BETWEEN m.created_at + 604800000*1 AND m.created_at + 604800000*2 THEN m.id END) w1,
        COUNT(DISTINCT CASE WHEN l.ts BETWEEN m.created_at + 604800000*2 AND m.created_at + 604800000*3 THEN m.id END) w2,
        COUNT(DISTINCT CASE WHEN l.ts BETWEEN m.created_at + 604800000*3 AND m.created_at + 604800000*4 THEN m.id END) w3,
        COUNT(DISTINCT CASE WHEN l.ts BETWEEN m.created_at + 604800000*4 AND m.created_at + 604800000*5 THEN m.id END) w4
       FROM members m LEFT JOIN point_log l ON l.uid=m.id
       WHERE m.created_at > ? GROUP BY wk ORDER BY wk DESC LIMIT 8`, Date.now() - 70 * 86400000),
    // 11 연속 출석 분포
    B(`SELECT CASE WHEN streak>=30 THEN '30일+' WHEN streak>=7 THEN '7~29일' WHEN streak>=3 THEN '3~6일' WHEN streak>=1 THEN '1~2일' ELSE '없음' END b, COUNT(*) n
       FROM profiles WHERE last_checkin >= ? GROUP BY b`, addDays(today, -1)),
  ]);
  const r = t.map((x) => x.results || []);
  const byDay = (rows) => Object.fromEntries(rows.map((x) => [x.day, x]));
  const posts = byDay(r[6]), cms = byDay(r[7]), rvs = byDay(r[8]), eng = byDay(r[2]);
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    days.push({ day: d, users: eng[d]?.users || 0, checkins: eng[d]?.checkins || 0, pts: eng[d]?.pts || 0, posts: posts[d]?.n || 0, comments: cms[d]?.n || 0, reviews: rvs[d]?.n || 0 });
    if (days.length > 400) break;
  }
  const v = r[0][0] || {}, mem = r[1][0] || {};
  return {
    from, to,
    visitors: { dau: v.dau || 0, wau: v.wau || 0, mau: v.mau || 0, stickiness: v.mau ? Math.round(((v.dau || 0) / v.mau) * 1000) / 10 : 0 },
    members: { dau: mem.dau || 0, wau: mem.wau || 0, mau: mem.mau || 0, stickiness: mem.mau ? Math.round(((mem.dau || 0) / mem.mau) * 1000) / 10 : 0 },
    days, actions: r[3], levels: r[4], top: r[5], totals: r[9][0] || {}, cohorts: r[10], streaks: r[11],
  };
}

/* ── 실시간 (최근 5분 / 30분) ── */
export async function realtime(env) {
  const now = Date.now();
  const t = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(DISTINCT vid) n FROM events WHERE ts > ?").bind(now - 5 * 60000),
    env.DB.prepare("SELECT COUNT(DISTINCT vid) n FROM events WHERE ts > ?").bind(now - 30 * 60000),
    env.DB.prepare("SELECT path, COUNT(DISTINCT vid) n FROM events WHERE ts > ? AND type='pageview' GROUP BY path ORDER BY n DESC LIMIT 10").bind(now - 30 * 60000),
    env.DB.prepare("SELECT type, label, path, ts, device, src FROM events WHERE ts > ? AND type <> 'leave' ORDER BY ts DESC LIMIT 30").bind(now - 30 * 60000),
    env.DB.prepare(`SELECT CAST((? - ts) / 60000 AS INTEGER) m, COUNT(DISTINCT vid) n FROM events WHERE ts > ? GROUP BY m ORDER BY m`).bind(now, now - 30 * 60000),
  ]);
  const r = t.map((x) => x.results || []);
  const perMin = Array.from({ length: 30 }, (_, i) => ({ m: 29 - i, n: 0 }));
  r[4].forEach((x) => { const i = 29 - x.m; if (perMin[i]) perMin[i].n = x.n; });
  return { now5: r[0][0]?.n || 0, now30: r[1][0]?.n || 0, pages: r[2], feed: r[3], perMin };
}

/* ── 언어(다국어 페이지)별 방문 ── */
export async function locales(env, url) {
  const { from, to } = rangeOf(url);
  const rows = await q.all(env, `SELECT CASE WHEN path LIKE '/en%' THEN 'en' WHEN path LIKE '/zh%' THEN 'zh' WHEN path LIKE '/ja%' THEN 'ja' ELSE 'ko' END lang,
      COUNT(*) pv, COUNT(DISTINCT vid) uv FROM events WHERE type='pageview' AND day BETWEEN ? AND ? GROUP BY lang`, from, to);
  const pages = await q.all(env, `SELECT path, COUNT(*) pv FROM events WHERE type='pageview' AND day BETWEEN ? AND ?
      AND (path LIKE '/en%' OR path LIKE '/zh%' OR path LIKE '/ja%') GROUP BY path ORDER BY pv DESC LIMIT 20`, from, to);
  return { from, to, rows, pages };
}

/* ── 커뮤니티 관리 목록 ── */
export async function communityAdmin(env, url) {
  const kind = ["posts", "comments", "reviews", "reports"].includes(url.searchParams.get("kind")) ? url.searchParams.get("kind") : "posts";
  const status = url.searchParams.get("status") || "";
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const off = (page - 1) * 50;
  const st = status ? "AND x.status=?" : "";
  const args = status ? [status] : [];
  let sql;
  if (kind === "posts") sql = `SELECT x.id, x.board, x.title, substr(x.body,1,200) body, x.created, x.views, x.likes, x.comments, x.status, x.uid, m.nickname FROM posts x LEFT JOIN members m ON m.id=x.uid WHERE 1=1 ${st} ORDER BY x.id DESC LIMIT 50 OFFSET ${off}`;
  else if (kind === "comments") sql = `SELECT x.id, x.post_id, substr(x.body,1,200) body, x.created, x.status, x.uid, m.nickname FROM comments x LEFT JOIN members m ON m.id=x.uid WHERE 1=1 ${st} ORDER BY x.id DESC LIMIT 50 OFFSET ${off}`;
  else if (kind === "reviews") sql = `SELECT x.id, x.space_id, x.rating, substr(x.body,1,200) body, x.created, x.helpful, x.status, x.uid, m.nickname FROM reviews x LEFT JOIN members m ON m.id=x.uid WHERE 1=1 ${st} ORDER BY x.id DESC LIMIT 50 OFFSET ${off}`;
  else sql = `SELECT x.id, x.kind, x.ref, x.reason, x.created, x.status, x.uid, m.nickname FROM reports x LEFT JOIN members m ON m.id=x.uid WHERE 1=1 ${st} ORDER BY x.id DESC LIMIT 50 OFFSET ${off}`;
  const list = await q.all(env, sql, ...args);
  return { kind, page, list };
}

/* ── 관리 동작 ── */
export async function moderate(env, b) {
  const table = { post: "posts", comment: "comments", review: "reviews", report: "reports" }[b.kind];
  if (!table) return { ok: false, error: "대상 오류" };
  const allowed = table === "reports" ? ["open", "done", "dismissed"] : ["ok", "hidden"];
  if (!allowed.includes(b.status)) return { ok: false, error: "상태값 오류" };
  await q.run(env, `UPDATE ${table} SET status=? WHERE id=?`, b.status, Number(b.id) || 0);
  if (table === "comments") {
    const c = await q.first(env, "SELECT post_id FROM comments WHERE id=?", Number(b.id) || 0);
    if (c) await q.run(env, "UPDATE posts SET comments=(SELECT COUNT(*) FROM comments WHERE post_id=? AND status='ok') WHERE id=?", c.post_id, c.post_id);
  }
  return { ok: true };
}

export async function points(env, b) {
  const uid = Number(b.uid) || 0;
  const pts = Math.round(Number(b.pts) || 0);
  if (!uid || !pts || Math.abs(pts) > 100000) return { ok: false, error: "회원 번호·포인트를 확인해 주세요" };
  const m = await q.first(env, "SELECT id FROM members WHERE id=?", uid);
  if (!m) return { ok: false, error: "없는 회원" };
  const r = await adjust(env, uid, pts, cleanText(b.memo, 60) || "운영자 조정");
  return { ok: true, ...r };
}

export async function ban(env, b) {
  const uid = Number(b.uid) || 0;
  await getProfile(env, uid);
  await q.run(env, "UPDATE profiles SET banned=? WHERE uid=?", b.on ? 1 : 0, uid);
  return { ok: true };
}
