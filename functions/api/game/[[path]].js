/* ------------------------------------------------------------
   활동 점수·등급·랭킹 API — /api/game/*
   GET  me                       내 포인트·등급·뱃지·오늘의 미션
   POST checkin                  출석 체크
   POST act {action, ref, meta}  둘러보기·찜·가이드·공유·예약·테스트·월드컵·프로필
   POST roulette                 오늘의 룰렛 (하루 1회, 서버 추첨)
   POST mission                  오늘의 미션 보상 받기
   POST title {badge}            대표 뱃지 설정 (Lv.3+)
   POST bio {bio}                한 줄 소개
   GET  ranking?period&by        랭킹 (week|month|all × points|posts|reviews|likes)
   GET  user/:id                 공개 프로필
   GET  hall                     명예의 전당 (Lv.6+)
   GET  stats                    공개 통계 (회원 수·오늘 출석 등)
   ------------------------------------------------------------ */
import { ensureSchema, q, json, readJson, sameOrigin, kst, currentMember, cleanText } from "../../_db.js";
import { award, checkin, getProfile, publicProfile, statsOf, badgesOf } from "../../_game.js";
import { ROULETTE, MISSIONS, TITLE_MIN_LEVEL, BADGE_MAP } from "../../../src/content/game.js";

const CLIENT_ACTIONS = new Set(["view", "wish", "guide", "share", "quiz", "worldcup", "profile"]);
const REF = /^[A-Za-z0-9가-힣_\-:.]{1,80}$/;

async function today(env, uid) {
  const { day } = kst();
  const rows = await q.all(env, "SELECT action, COUNT(*) n, SUM(pts) p FROM point_log WHERE uid=? AND day=? GROUP BY action", uid, day);
  const by = Object.fromEntries(rows.map((r) => [r.action, r]));
  const n = (a) => by[a]?.n || 0;
  const missions = MISSIONS.map((m) => {
    const have = m.key === "social" ? n("post") + n("comment") + n("review") : n(m.key);
    return { ...m, have: Math.min(have, m.need), done: have >= m.need };
  });
  return {
    day,
    earned: rows.reduce((a, r) => a + (r.p || 0), 0),
    checked: n("checkin") > 0,
    rouletted: n("roulette") > 0,
    roulettePts: by.roulette?.p ?? null,
    missionClaimed: n("mission") > 0,
    worldcupDone: n("worldcup") > 0,
    missions,
  };
}

async function me(env, m) {
  const p = await getProfile(env, m.id);
  const log = await q.all(env, "SELECT action, pts, ts, ref FROM point_log WHERE uid=? AND pts<>0 ORDER BY id DESC LIMIT 30", m.id);
  const rank = await q.first(env, "SELECT COUNT(*)+1 r FROM profiles WHERE points > ? AND banned=0", p.points || 0);
  return { profile: publicProfile(m, p), rank: rank?.r || 1, today: await today(env, m.id), log, stats: statsOf(p) };
}

function periodStart(period) {
  const now = Date.now();
  if (period === "week") return kst(now - 6 * 86400000).day;
  if (period === "month") return kst(now).day.slice(0, 8) + "01";
  return null;
}

async function ranking(env, url, m) {
  const period = ["week", "month", "all"].includes(url.searchParams.get("period")) ? url.searchParams.get("period") : "week";
  const by = ["points", "posts", "reviews", "likes"].includes(url.searchParams.get("by")) ? url.searchParams.get("by") : "points";
  const from = periodStart(period);
  let sql, args = [];
  if (by === "points") {
    if (!from) sql = "SELECT p.uid, p.points score FROM profiles p WHERE p.banned=0 AND p.points>0 ORDER BY p.points DESC LIMIT 50";
    else { sql = "SELECT l.uid, SUM(l.pts) score FROM point_log l JOIN profiles p ON p.uid=l.uid WHERE p.banned=0 AND l.day>=? GROUP BY l.uid HAVING score>0 ORDER BY score DESC LIMIT 50"; args = [from]; }
  } else if (by === "posts") {
    sql = `SELECT uid, COUNT(*) score FROM posts WHERE status='ok' ${from ? "AND day>=?" : ""} GROUP BY uid ORDER BY score DESC LIMIT 50`; args = from ? [from] : [];
  } else if (by === "reviews") {
    sql = `SELECT uid, COUNT(*) score FROM reviews WHERE status='ok' ${from ? "AND day>=?" : ""} GROUP BY uid ORDER BY score DESC LIMIT 50`; args = from ? [from] : [];
  } else {
    sql = `SELECT uid, COUNT(*) score FROM point_log WHERE action='like_got' ${from ? "AND day>=?" : ""} GROUP BY uid ORDER BY score DESC LIMIT 50`; args = from ? [from] : [];
  }
  const rows = await q.all(env, sql, ...args);
  const ids = rows.map((r) => r.uid);
  let info = {};
  if (ids.length) {
    const ph = ids.map(() => "?").join(",");
    const mem = await q.all(env, `SELECT m.id, m.nickname, p.level, p.title, p.points FROM members m LEFT JOIN profiles p ON p.uid=m.id WHERE m.id IN (${ph})`, ...ids);
    info = Object.fromEntries(mem.map((x) => [x.id, x]));
  }
  const list = rows.filter((r) => info[r.uid]).map((r, i) => ({
    rank: i + 1, uid: r.uid, score: r.score, nickname: info[r.uid].nickname, level: info[r.uid].level || 1, title: info[r.uid].title || null, points: info[r.uid].points || 0,
  }));
  const mine = m ? list.find((x) => x.uid === m.id) || null : null;
  return { period, by, from, list, mine };
}

async function userProfile(env, id) {
  const m = await q.first(env, "SELECT id, nickname, created_at FROM members WHERE id=? AND status='active'", id);
  if (!m) return null;
  const p = await getProfile(env, id);
  const posts = await q.all(env, "SELECT id, board, title, created, likes, comments FROM posts WHERE uid=? AND status='ok' ORDER BY id DESC LIMIT 10", id);
  const reviews = await q.all(env, "SELECT id, space_id, rating, body, created FROM reviews WHERE uid=? AND status='ok' ORDER BY id DESC LIMIT 10", id);
  return { profile: publicProfile(m, p), posts, reviews };
}

export async function onRequest({ request, env, params }) {
  const url = new URL(request.url);
  const parts = params.path || [];
  const action = parts[0] || "";
  if (!env.DB) return json({ ok: false, error: "준비 중입니다", code: "no-db" }, 503);
  await ensureSchema(env);
  const m = await currentMember(env, request);

  try {
    if (request.method === "GET") {
      if (action === "ranking") return json({ ok: true, ...(await ranking(env, url, m)) });
      if (action === "user") {
        const r = await userProfile(env, Number(parts[1]) || 0);
        return r ? json({ ok: true, ...r }) : json({ ok: false, error: "없는 회원이에요" }, 404);
      }
      if (action === "hall") {
        const list = await q.all(env, "SELECT m.id uid, m.nickname, p.level, p.points, p.title FROM profiles p JOIN members m ON m.id=p.uid WHERE p.level>=6 AND p.banned=0 AND m.status='active' ORDER BY p.points DESC LIMIT 30");
        return json({ ok: true, list });
      }
      if (action === "stats") {
        const { day } = kst();
        const t = await env.DB.batch([
          env.DB.prepare("SELECT COUNT(*) n FROM members WHERE status='active'"),
          env.DB.prepare("SELECT COUNT(*) n FROM point_log WHERE day=? AND action='checkin'").bind(day),
          env.DB.prepare("SELECT COUNT(*) n FROM posts WHERE status='ok'"),
          env.DB.prepare("SELECT COUNT(*) n FROM reviews WHERE status='ok'"),
        ]);
        const v = t.map((x) => x.results?.[0]?.n || 0);
        return json({ ok: true, members: v[0], checkinsToday: v[1], posts: v[2], reviews: v[3] });
      }
      if (action === "me") {
        if (!m) return json({ ok: true, guest: true });
        return json({ ok: true, ...(await me(env, m)) });
      }
      return json({ ok: false, error: "알 수 없는 요청" }, 404);
    }

    if (request.method !== "POST") return json({ ok: false, error: "허용되지 않은 요청" }, 405);
    if (!sameOrigin(request)) return json({ ok: false, error: "잘못된 요청 출처" }, 403);
    if (!m) return json({ ok: false, error: "로그인이 필요해요", code: "login" }, 401);
    const b = (await readJson(request)) || {};

    if (action === "checkin") {
      const r = await checkin(env, m.id);
      if (!r.ok && r.reason === "done") return json({ ok: false, error: "오늘은 이미 출석했어요", ...r });
      return json({ ...r, today: await today(env, m.id) });
    }

    if (action === "act") {
      const a = String(b.action || "");
      if (!CLIENT_ACTIONS.has(a)) return json({ ok: false, error: "지원하지 않는 활동" }, 400);
      const ref = b.ref == null ? null : String(b.ref);
      if (ref && !REF.test(ref)) return json({ ok: false, error: "잘못된 대상" }, 400);
      if (["view", "wish", "guide"].includes(a) && !ref) return json({ ok: false, error: "대상이 필요해요" }, 400);
      if (a === "profile") {
        const full = await q.first(env, "SELECT region, interests FROM members WHERE id=?", m.id);
        const p = await getProfile(env, m.id);
        if (!full?.region || !full?.interests || !p.bio) return json({ ok: false, error: "지역·관심사·한 줄 소개를 모두 채워 주세요" }, 400);
      }
      const meta = {
        c1: typeof b.meta?.c1 === "string" ? b.meta.c1.slice(0, 20) : undefined,
        sido: typeof b.meta?.sido === "string" ? b.meta.sido.slice(0, 10) : undefined,
        result: typeof b.meta?.result === "string" ? b.meta.result.slice(0, 20) : undefined,
      };
      const r = await award(env, m.id, a, { ref, meta });
      return json(r);
    }

    if (action === "roulette") {
      const t = await today(env, m.id);
      if (t.rouletted) return json({ ok: false, error: "룰렛은 하루 한 번이에요", pts: t.roulettePts });
      const total = ROULETTE.reduce((a, x) => a + x.w, 0);
      let pick = crypto.getRandomValues(new Uint32Array(1))[0] % total, pts = ROULETTE[0].pts;
      for (const x of ROULETTE) { if (pick < x.w) { pts = x.pts; break; } pick -= x.w; }
      const idx = ROULETTE.findIndex((x) => x.pts === pts);
      if (pts === 100) {
        const p = await getProfile(env, m.id);
        const st = statsOf(p); st.jackpot = 1;
        await q.run(env, "UPDATE profiles SET stats=? WHERE uid=?", JSON.stringify(st), m.id);
      }
      const r = await award(env, m.id, "roulette", { pts, ref: kst().day });
      return json({ ...r, slot: idx, pts });
    }

    if (action === "mission") {
      const t = await today(env, m.id);
      if (t.missionClaimed) return json({ ok: false, error: "오늘 미션 보상은 이미 받았어요" });
      if (!t.missions.every((x) => x.done)) return json({ ok: false, error: "아직 남은 미션이 있어요" });
      const r = await award(env, m.id, "mission", { ref: t.day });
      return json({ ...r, today: await today(env, m.id) });
    }

    if (action === "title") {
      const p = await getProfile(env, m.id);
      const id = b.badge ? String(b.badge) : null;
      if (id) {
        if ((p.level || 1) < TITLE_MIN_LEVEL) return json({ ok: false, error: `대표 뱃지는 Lv.${TITLE_MIN_LEVEL}부터 달 수 있어요` }, 400);
        if (!BADGE_MAP[id] || !badgesOf(p).includes(id)) return json({ ok: false, error: "아직 얻지 못한 뱃지예요" }, 400);
      }
      await q.run(env, "UPDATE profiles SET title=? WHERE uid=?", id, m.id);
      return json({ ok: true, title: id });
    }

    if (action === "bio") {
      const bio = cleanText(b.bio, 80);
      await getProfile(env, m.id);
      await q.run(env, "UPDATE profiles SET bio=? WHERE uid=?", bio, m.id);
      return json({ ok: true, bio });
    }
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "처리 중 오류가 났어요" }, 500);
  }
  return json({ ok: false, error: "알 수 없는 요청" }, 404);
}
