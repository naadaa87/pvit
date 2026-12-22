/* ------------------------------------------------------------
   커뮤니티 API — /api/community/*
   GET    posts?board&sort&page&q&space     글 목록
   GET    posts/:id                         글 + 댓글 (조회수 +1)
   POST   posts {board,title,body,space_id} 글쓰기
   POST   posts/:id/edit {title,body}       수정 (본인)
   POST   posts/:id/delete                  삭제 (본인)
   POST   posts/:id/like                    공감 토글
   POST   posts/:id/comments {body}         댓글
   POST   comments/:id/delete               댓글 삭제 (본인)
   GET    reviews?space=ID                  공간 후기 + 평균 별점
   POST   reviews {space_id,rating,body,purpose,visit}  후기 작성·수정 (공간당 1개)
   POST   reviews/:id/helpful               '도움돼요' 토글
   POST   reviews/:id/delete                후기 삭제 (본인)
   POST   report {kind,ref,reason}          신고
   GET    recent                            홈 화면용 최신 글·후기
   ------------------------------------------------------------ */
import { ensureSchema, q, json, readJson, sameOrigin, kst, currentMember, cleanText } from "../../_db.js";
import { award, getProfile } from "../../_game.js";
import { BOARD_MAP } from "../../../src/content/game.js";

const PAGE = 20;
const SPACE_ID = /^PVIT-\d{3,6}$/;
const LIMIT = { post: 10, comment: 60, report: 20 };
const PURPOSES = ["데이트", "가족", "친구", "회사·팀", "혼자", "기념일", "기타"];

async function dailyCount(env, table, uid) {
  const r = await q.first(env, `SELECT COUNT(*) n FROM ${table} WHERE uid=? AND day=?`, uid, kst().day);
  return r?.n || 0;
}
async function mustActive(env, m) {
  const p = await getProfile(env, m.id);
  return !p.banned;
}

const authorCols = "m.nickname, pr.level, pr.title AS title_b";
const authorJoin = "LEFT JOIN members m ON m.id = x.uid LEFT JOIN profiles pr ON pr.uid = x.uid";

async function listPosts(env, url) {
  const board = url.searchParams.get("board") || "";
  const sort = url.searchParams.get("sort") === "hot" ? "hot" : "new";
  const page = Math.max(1, Math.min(200, Number(url.searchParams.get("page")) || 1));
  const kw = cleanText(url.searchParams.get("q") || "", 40);
  const space = url.searchParams.get("space") || "";
  const conds = ["x.status='ok'"], args = [];
  if (BOARD_MAP[board]) { conds.push("x.board=?"); args.push(board); }
  if (kw) { conds.push("(x.title LIKE ? OR x.body LIKE ?)"); args.push(`%${kw}%`, `%${kw}%`); }
  if (SPACE_ID.test(space)) { conds.push("x.space_id=?"); args.push(space); }
  const where = "WHERE " + conds.join(" AND ");
  const order = sort === "hot"
    ? "ORDER BY (x.likes * 3 + x.comments * 2 + x.views * 0.1) / ((? - x.created) / 3600000.0 + 2) DESC"
    : "ORDER BY x.id DESC";
  const orderArgs = sort === "hot" ? [Date.now()] : [];
  const t = await env.DB.batch([
    env.DB.prepare(`SELECT COUNT(*) n FROM posts x ${where}`).bind(...args),
    env.DB.prepare(`SELECT x.id, x.uid, x.board, x.title, substr(x.body,1,140) excerpt, x.space_id, x.created, x.views, x.likes, x.comments, ${authorCols}
      FROM posts x ${authorJoin} ${where} ${order} LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`).bind(...args, ...orderArgs),
  ]);
  return { total: t[0].results?.[0]?.n || 0, page, pageSize: PAGE, list: t[1].results || [] };
}

async function getPost(env, id, m) {
  const post = await q.first(env, `SELECT x.*, ${authorCols} FROM posts x ${authorJoin} WHERE x.id=? AND x.status='ok'`, id);
  if (!post) return null;
  await q.run(env, "UPDATE posts SET views = views + 1 WHERE id=?", id);
  const comments = await q.all(env, `SELECT x.id, x.uid, x.body, x.created, ${authorCols} FROM comments x ${authorJoin} WHERE x.post_id=? AND x.status='ok' ORDER BY x.id LIMIT 300`, id);
  let liked = false;
  if (m) liked = !!(await q.first(env, "SELECT 1 x FROM reactions WHERE kind='post' AND ref=? AND uid=?", String(id), m.id));
  return { post: { ...post, views: post.views + 1, mine: m ? post.uid === m.id : false }, comments: comments.map((c) => ({ ...c, mine: m ? c.uid === m.id : false })), liked };
}

async function reviewsOf(env, space, m) {
  const list = await q.all(env, `SELECT x.id, x.uid, x.rating, x.body, x.purpose, x.visit, x.created, x.helpful, rr.body AS reply, ${authorCols}
    FROM reviews x ${authorJoin} LEFT JOIN review_replies rr ON rr.review_id = x.id WHERE x.space_id=? AND x.status='ok' ORDER BY x.helpful DESC, x.id DESC LIMIT 100`, space);
  const agg = await q.first(env, "SELECT COUNT(*) n, AVG(rating) avg FROM reviews WHERE space_id=? AND status='ok'", space);
  const dist = await q.all(env, "SELECT rating, COUNT(*) n FROM reviews WHERE space_id=? AND status='ok' GROUP BY rating", space);
  let helped = [];
  if (m && list.length) {
    const rows = await q.all(env, `SELECT ref FROM reactions WHERE kind='review' AND uid=? AND ref IN (${list.map(() => "?").join(",")})`, m.id, ...list.map((r) => String(r.id)));
    helped = rows.map((r) => Number(r.ref));
  }
  return {
    count: agg?.n || 0, avg: agg?.avg ? Math.round(agg.avg * 10) / 10 : null,
    dist: Object.fromEntries(dist.map((d) => [d.rating, d.n])),
    list: list.map((r) => ({ ...r, mine: m ? r.uid === m.id : false, helpedByMe: helped.includes(r.id) })),
  };
}

async function toggle(env, kind, ref, uid) {
  const had = await q.first(env, "SELECT 1 x FROM reactions WHERE kind=? AND ref=? AND uid=?", kind, ref, uid);
  if (had) await q.run(env, "DELETE FROM reactions WHERE kind=? AND ref=? AND uid=?", kind, ref, uid);
  else await q.run(env, "INSERT INTO reactions (kind, ref, uid, created) VALUES (?,?,?,?)", kind, ref, uid, Date.now());
  return !had;
}

export async function onRequest({ request, env, params }) {
  const url = new URL(request.url);
  const p = params.path || [];
  if (!env.DB) return json({ ok: false, error: "커뮤니티 준비 중입니다", code: "no-db" }, 503);
  await ensureSchema(env);
  const m = await currentMember(env, request);
  const [a, idRaw, sub] = p;
  const id = Number(idRaw) || 0;

  try {
    if (request.method === "GET") {
      if (a === "posts" && !idRaw) return json({ ok: true, ...(await listPosts(env, url)) });
      if (a === "posts" && id) {
        const r = await getPost(env, id, m);
        return r ? json({ ok: true, ...r }) : json({ ok: false, error: "삭제되었거나 없는 글이에요" }, 404);
      }
      if (a === "reviews") {
        const space = url.searchParams.get("space") || "";
        if (!SPACE_ID.test(space)) return json({ ok: false, error: "공간 번호 오류" }, 400);
        return json({ ok: true, ...(await reviewsOf(env, space, m)) });
      }
      if (a === "recent") {
        const t = await env.DB.batch([
          env.DB.prepare(`SELECT x.id, x.board, x.title, x.created, x.likes, x.comments, ${authorCols} FROM posts x ${authorJoin} WHERE x.status='ok' ORDER BY x.id DESC LIMIT 6`),
          env.DB.prepare(`SELECT x.id, x.space_id, x.rating, substr(x.body,1,90) body, x.created, ${authorCols} FROM reviews x ${authorJoin} WHERE x.status='ok' ORDER BY x.id DESC LIMIT 6`),
        ]);
        return json({ ok: true, posts: t[0].results || [], reviews: t[1].results || [] });
      }
      if (a === "summary") {
        // 공간별 평균 별점 (목록 화면용, 후기 있는 공간만)
        const rows = await q.all(env, "SELECT space_id, COUNT(*) n, ROUND(AVG(rating),1) avg FROM reviews WHERE status='ok' GROUP BY space_id");
        return json({ ok: true, map: Object.fromEntries(rows.map((r) => [r.space_id, [r.avg, r.n]])) }, 200, { "Cache-Control": "public, max-age=300" });
      }
      return json({ ok: false, error: "알 수 없는 요청" }, 404);
    }

    if (request.method !== "POST") return json({ ok: false, error: "허용되지 않은 요청" }, 405);
    if (!sameOrigin(request)) return json({ ok: false, error: "잘못된 요청 출처" }, 403);
    if (!m) return json({ ok: false, error: "로그인이 필요해요", code: "login" }, 401);
    if (!(await mustActive(env, m))) return json({ ok: false, error: "활동이 제한된 계정이에요. 고객센터로 문의해 주세요." }, 403);
    const b = (await readJson(request)) || {};
    const now = Date.now();
    const day = kst(now).day;

    /* 글쓰기 */
    if (a === "posts" && !idRaw) {
      const board = BOARD_MAP[b.board] ? b.board : "free";
      const title = cleanText(b.title, 80);
      const body = cleanText(b.body, 5000);
      if (title.length < 2) return json({ ok: false, error: "제목을 2자 이상 써 주세요", field: "title" }, 400);
      if (body.length < 10) return json({ ok: false, error: "내용을 10자 이상 써 주세요", field: "body" }, 400);
      if ((await dailyCount(env, "posts", m.id)) >= LIMIT.post) return json({ ok: false, error: "글은 하루 10개까지 쓸 수 있어요" }, 429);
      const space = SPACE_ID.test(b.space_id || "") ? b.space_id : null;
      const r = await q.run(env, "INSERT INTO posts (uid, board, title, body, space_id, created, updated, day) VALUES (?,?,?,?,?,?,?,?)", m.id, board, title, body, space, now, now, day);
      const pid = r.meta?.last_row_id;
      const game = await award(env, m.id, "post", { ref: String(pid) });
      if (body.length >= 300) await award(env, m.id, "post_long", { ref: String(pid) });
      return json({ ok: true, id: pid, game });
    }

    if (a === "posts" && id) {
      const post = await q.first(env, "SELECT * FROM posts WHERE id=? AND status='ok'", id);
      if (!post) return json({ ok: false, error: "없는 글이에요" }, 404);

      if (sub === "edit") {
        if (post.uid !== m.id) return json({ ok: false, error: "본인 글만 고칠 수 있어요" }, 403);
        const title = cleanText(b.title, 80), body = cleanText(b.body, 5000);
        if (title.length < 2 || body.length < 10) return json({ ok: false, error: "제목 2자·내용 10자 이상" }, 400);
        await q.run(env, "UPDATE posts SET title=?, body=?, updated=? WHERE id=?", title, body, now, id);
        return json({ ok: true });
      }
      if (sub === "delete") {
        if (post.uid !== m.id) return json({ ok: false, error: "본인 글만 지울 수 있어요" }, 403);
        await q.run(env, "UPDATE posts SET status='deleted' WHERE id=?", id);
        return json({ ok: true });
      }
      if (sub === "like") {
        if (post.uid === m.id) return json({ ok: false, error: "내 글에는 공감할 수 없어요" }, 400);
        const on = await toggle(env, "post", String(id), m.id);
        await q.run(env, `UPDATE posts SET likes = MAX(0, likes ${on ? "+ 1" : "- 1"}) WHERE id=?`, id);
        // 공감 P 는 처음 공감할 때만 (취소-재공감 반복 방지: like_got 은 once/ref)
        if (on) await award(env, post.uid, "like_got", { ref: `p${id}:${m.id}` }).catch(() => null);
        const row = await q.first(env, "SELECT likes FROM posts WHERE id=?", id);
        return json({ ok: true, liked: on, likes: row?.likes || 0 });
      }
      if (sub === "comments") {
        const body = cleanText(b.body, 1000);
        if (body.length < 2) return json({ ok: false, error: "댓글을 2자 이상 써 주세요" }, 400);
        if ((await dailyCount(env, "comments", m.id)) >= LIMIT.comment) return json({ ok: false, error: "댓글은 하루 60개까지예요" }, 429);
        const r = await q.run(env, "INSERT INTO comments (post_id, uid, body, created, day) VALUES (?,?,?,?,?)", id, m.id, body, now, day);
        await q.run(env, "UPDATE posts SET comments = comments + 1 WHERE id=?", id);
        const game = post.uid !== m.id ? await award(env, m.id, "comment", { ref: String(r.meta?.last_row_id) }) : null;
        return json({ ok: true, id: r.meta?.last_row_id, game });
      }
    }

    if (a === "comments" && id && sub === "delete") {
      const c = await q.first(env, "SELECT * FROM comments WHERE id=? AND status='ok'", id);
      if (!c) return json({ ok: false, error: "없는 댓글이에요" }, 404);
      if (c.uid !== m.id) return json({ ok: false, error: "본인 댓글만 지울 수 있어요" }, 403);
      await q.run(env, "UPDATE comments SET status='deleted' WHERE id=?", id);
      await q.run(env, "UPDATE posts SET comments = MAX(0, comments - 1) WHERE id=?", c.post_id);
      return json({ ok: true });
    }

    /* 후기 */
    if (a === "reviews" && !idRaw) {
      const space = String(b.space_id || "");
      if (!SPACE_ID.test(space)) return json({ ok: false, error: "공간 번호 오류" }, 400);
      const rating = Math.round(Number(b.rating));
      if (!(rating >= 1 && rating <= 5)) return json({ ok: false, error: "별점을 골라 주세요", field: "rating" }, 400);
      const body = cleanText(b.body, 2000);
      if (body.length < 20) return json({ ok: false, error: "후기는 20자 이상 써 주세요", field: "body" }, 400);
      const purpose = PURPOSES.includes(b.purpose) ? b.purpose : null;
      const visit = /^\d{4}-\d{2}$/.test(b.visit || "") ? b.visit : null;
      const had = await q.first(env, "SELECT id FROM reviews WHERE space_id=? AND uid=?", space, m.id);
      if (had) {
        await q.run(env, "UPDATE reviews SET rating=?, body=?, purpose=?, visit=?, status='ok' WHERE id=?", rating, body, purpose, visit, had.id);
        return json({ ok: true, id: had.id, updated: true });
      }
      const r = await q.run(env, "INSERT INTO reviews (space_id, uid, rating, body, purpose, visit, created, day) VALUES (?,?,?,?,?,?,?,?)", space, m.id, rating, body, purpose, visit, now, day);
      const game = await award(env, m.id, "review", { ref: space });
      return json({ ok: true, id: r.meta?.last_row_id, game });
    }
    if (a === "reviews" && id && sub === "helpful") {
      const rv = await q.first(env, "SELECT * FROM reviews WHERE id=? AND status='ok'", id);
      if (!rv) return json({ ok: false, error: "없는 후기예요" }, 404);
      if (rv.uid === m.id) return json({ ok: false, error: "내 후기에는 누를 수 없어요" }, 400);
      const on = await toggle(env, "review", String(id), m.id);
      await q.run(env, `UPDATE reviews SET helpful = MAX(0, helpful ${on ? "+ 1" : "- 1"}) WHERE id=?`, id);
      if (on) await award(env, rv.uid, "like_got", { ref: `r${id}:${m.id}` }).catch(() => null);
      const row = await q.first(env, "SELECT helpful FROM reviews WHERE id=?", id);
      return json({ ok: true, on, helpful: row?.helpful || 0 });
    }
    if (a === "reviews" && id && sub === "delete") {
      const rv = await q.first(env, "SELECT * FROM reviews WHERE id=?", id);
      if (!rv || rv.uid !== m.id) return json({ ok: false, error: "본인 후기만 지울 수 있어요" }, 403);
      await q.run(env, "UPDATE reviews SET status='deleted' WHERE id=?", id);
      return json({ ok: true });
    }

    /* 신고 */
    if (a === "report") {
      const kind = ["post", "comment", "review"].includes(b.kind) ? b.kind : null;
      if (!kind || !b.ref) return json({ ok: false, error: "신고 대상 오류" }, 400);
      const n = await q.first(env, "SELECT COUNT(*) n FROM reports WHERE uid=? AND created > ?", m.id, now - 86400000);
      if ((n?.n || 0) >= LIMIT.report) return json({ ok: false, error: "신고는 하루 20건까지예요" }, 429);
      await q.run(env, "INSERT INTO reports (kind, ref, uid, reason, created) VALUES (?,?,?,?,?)", kind, String(b.ref).slice(0, 20), m.id, cleanText(b.reason, 200) || "기타", now);
      return json({ ok: true });
    }
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "처리 중 오류가 났어요" }, 500);
  }
  return json({ ok: false, error: "알 수 없는 요청" }, 404);
}
