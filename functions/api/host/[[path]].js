/* ------------------------------------------------------------
   호스트 API — 로그인한 회원만, 자기 공간만
   GET  me                               내 공간·예약 요청·핫딜·후기
   POST save      {id?, data, claim?}    임시 저장 / 수정
   POST submit    {id}                   입점 신청 (검수 요청)
   POST open      {id, on}               노출 켜기·끄기
   POST remove    {id}                   공간 삭제
   POST photo?space=ID  (multipart: full, thumb)   사진 올리기
   POST photos/order {space, ids}        사진 순서 (첫 장이 대표)
   POST photos/remove {id}
   POST booking   {id, status, reply?}   예약 요청 확정·거절·이용 완료
   POST deal      {space, title, from, to, cond, original, sale} / deal/end {id}
   POST reply     {review, body}         후기 답글
   ------------------------------------------------------------ */
import { ensureSchema, q, json, readJson, sameOrigin, currentMember, kst, isDay, randomHex, cleanText } from "../../_db.js";
import { cleanData, firstProblem, KEY_FIELDS, MAX_PHOTOS } from "../../../src/lib/host-model.js";
import { photosOf, shape, publicId, removeSpace, SITE } from "../../_host.js";
import { putPhoto, delPhoto, sniff } from "../../_photo.js";
import { notifyAdmin } from "../../_lib.js";
import { sendMail, mailOn } from "../../_mail.js";

const MAX_SPACES = 60;
const bad = (error, status = 400, extra = {}) => json({ ok: false, error, ...extra }, status);

async function own(env, me, id) {
  return q.first(env, "SELECT * FROM host_spaces WHERE id=? AND uid=?", String(id || ""), me.id);
}
async function one(env, row) {
  const ph = await photosOf(env, [row.id]);
  return shape(row, ph[row.id]);
}

export async function onRequest({ request, env, params, waitUntil }) {
  if (!env.DB) return bad("지금은 접수 준비 중입니다. 잠시 후 다시 시도해 주세요.", 503, { code: "no-db" });
  await ensureSchema(env);
  const url = new URL(request.url);
  const action = (params.path || []).join("/");
  const me = await currentMember(env, request);
  if (!me) return bad("로그인이 필요해요", 401, { code: "login" });
  const later = (p) => waitUntil(Promise.resolve(p).catch((e) => console.error(e)));

  /* ---------- 조회 ---------- */
  if (request.method === "GET" && action === "me") {
    const rows = await q.all(env, "SELECT * FROM host_spaces WHERE uid=? ORDER BY updated DESC", me.id);
    const ph = await photosOf(env, rows.map((r) => r.id));
    const pubIds = rows.filter((r) => r.approved).map(publicId).slice(0, 90);
    const [bookings, deals, reviews] = await Promise.all([
      q.all(env, "SELECT id, space_id, space_name, name, phone, date, start, hours, people, purpose, memo, status, reply, created FROM bookings WHERE host_uid=? ORDER BY created DESC LIMIT 300", me.id),
      q.all(env, "SELECT id, space_id, title, date_from, date_to, cond, original, sale, status, note, created FROM host_deals WHERE uid=? ORDER BY id DESC LIMIT 100", me.id),
      pubIds.length ? q.all(env, `SELECT x.id, x.space_id, x.rating, x.body, x.visit, x.created, m.nickname, r.body reply FROM reviews x
        LEFT JOIN members m ON m.id=x.uid LEFT JOIN review_replies r ON r.review_id=x.id
        WHERE x.status='ok' AND x.space_id IN (${pubIds.map(() => "?").join(",")}) ORDER BY x.id DESC LIMIT 100`, ...pubIds) : [],
    ]);
    return json({ ok: true, spaces: rows.map((r) => shape(r, ph[r.id])), bookings, deals, reviews, mail: mailOn(env), today: kst().day });
  }
  if (request.method !== "POST") return bad("허용되지 않은 요청", 405);
  if (!sameOrigin(request)) return bad("잘못된 요청 출처", 403);

  /* ---------- 사진 올리기 (파일 전송이라 JSON 이 아님) ---------- */
  if (action === "photo") {
    if (Number(request.headers.get("Content-Length") || 0) > 6 * 1024 * 1024) return bad("사진 용량이 너무 커요", 413);
    const row = await own(env, me, url.searchParams.get("space"));
    if (!row) return bad("공간을 찾지 못했어요", 404);
    const c = await q.first(env, "SELECT COUNT(*) n, MAX(sort) m FROM host_photos WHERE space_id=?", row.id);
    if (c.n >= MAX_PHOTOS) return bad(`사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요`);
    const form = await request.formData().catch(() => null);
    const full = form?.get("full"), thumb = form?.get("thumb");
    if (!full || typeof full === "string") return bad("사진 파일이 없어요");
    const buf = await full.arrayBuffer();
    if (buf.byteLength > 1.9 * 1024 * 1024) return bad("사진 용량이 너무 커요", 413);
    if (!sniff(buf)) return bad("사진 파일(JPG·PNG)만 올릴 수 있어요");
    const id = randomHex(12);
    await putPhoto(env, id, buf);
    if (thumb && typeof thumb !== "string") {
      const tb = await thumb.arrayBuffer();
      if (tb.byteLength < 600 * 1024 && sniff(tb)) await putPhoto(env, id + "_t", tb);
    }
    await q.run(env, "INSERT INTO host_photos (id, space_id, uid, sort, size, created) VALUES (?,?,?,?,?,?)", id, row.id, me.id, (c.m ?? -1) + 1, buf.byteLength, Date.now());
    return json({ ok: true, id });
  }

  const b = (await readJson(request)) || {};
  const now = Date.now();

  /* ---------- 저장 ---------- */
  if (action === "save") {
    const data = cleanData(b.data);
    if (!b.id) {
      const n = await q.first(env, "SELECT COUNT(*) n, SUM(status='draft') d FROM host_spaces WHERE uid=?", me.id);
      if (n.n >= MAX_SPACES || n.d >= 20) return bad("작성 중인 공간이 너무 많아요. 쓰지 않는 신청서를 먼저 지워주세요.");
      const claim = /^PVIT-[1-4]\d{4}$/.test(b.claim || "") ? b.claim : null;
      const r = await q.run(env, "INSERT INTO host_spaces (uid, status, claim, data, created, updated) VALUES (?, 'draft', ?, ?, ?, ?)", me.id, claim, JSON.stringify(data), now, now);
      const no = r.meta?.last_row_id;
      const id = `PVIT-${50000 + no}`;
      await q.run(env, "UPDATE host_spaces SET id=? WHERE no=?", id, no);
      return json({ ok: true, space: await one(env, await own(env, me, id)) });
    }
    const row = await own(env, me, b.id);
    if (!row) return bad("공간을 찾지 못했어요", 404);
    if (row.status === "rejected") return bad("입점이 어려운 공간으로 안내드린 신청이에요. 새로 신청해 주세요.");
    let pub = row.pub, recheck = row.recheck;
    if (row.status !== "draft" && row.status !== "fix") {
      const c = await q.first(env, "SELECT COUNT(*) n FROM host_photos WHERE space_id=?", row.id);
      const p = firstProblem(data, c.n);
      if (p) return bad(p.error, 400, { step: p.step, field: p.field });
    }
    // 노출 중인 공간: 요금·소개·시설 등은 바로 반영, 이름·유형·주소는 확인 뒤 반영
    if (row.pub) {
      const old = JSON.parse(row.pub);
      const next = { ...data };
      recheck = 0;
      for (const k of KEY_FIELDS) if (String(old[k] ?? "") !== String(data[k] ?? "")) { next[k] = old[k]; recheck = 1; }
      pub = JSON.stringify(next);
    }
    await q.run(env, "UPDATE host_spaces SET data=?, pub=?, recheck=?, note=?, updated=? WHERE id=?", JSON.stringify(data), pub, recheck, row.status === "fix" ? row.note : null, now, row.id);
    if (recheck && !row.recheck) later(notifyAdmin(env, `[프빗] 등록 정보 변경 확인 요청 — ${data.name}`, `${row.id} · ${me.email}`));
    return json({ ok: true, space: await one(env, await own(env, me, row.id)) });
  }

  /* ---------- 입점 신청 ---------- */
  if (action === "submit") {
    const row = await own(env, me, b.id);
    if (!row) return bad("공간을 찾지 못했어요", 404);
    if (!["draft", "fix"].includes(row.status)) return bad("이미 접수된 신청이에요");
    if (b.agree !== true) return bad("등록 동의가 필요해요");
    const data = JSON.parse(row.data);
    const c = await q.first(env, "SELECT COUNT(*) n FROM host_photos WHERE space_id=?", row.id);
    const p = firstProblem(data, c.n);
    if (p) return bad(p.error, 400, { step: p.step, field: p.field });
    if (row.claim) {
      const taken = await q.first(env, "SELECT id FROM host_spaces WHERE claim=? AND id<>? AND status='live'", row.claim, row.id);
      if (taken) return bad("이미 다른 호스트가 관리 중인 공간이에요. 본인 공간이 맞다면 문의해 주세요.", 409);
    }
    await env.DB.batch([
      env.DB.prepare("UPDATE host_spaces SET status='review', note=NULL, submitted=?, updated=? WHERE id=?").bind(now, now, row.id),
      env.DB.prepare("INSERT OR REPLACE INTO submissions (id, kind, created_at, day, status, title, contact, ref, payload) VALUES (?, 'apply', ?, ?, 'new', ?, ?, ?, ?)")
        .bind(row.id, row.submitted || now, kst(row.submitted || now).day, data.name, `${data.manager} · ${data.phone} · ${me.email}`.slice(0, 200), row.claim || "", JSON.stringify({ ...data, email: me.email, photos: c.n })),
    ]);
    later(notifyAdmin(env, `[프빗] ${row.status === "fix" ? "보완 완료" : "새 입점 신청"} — ${data.name}`, `${data.c3} · ${data.addr}\n담당자 ${data.manager} ${data.phone}\n확인: ${SITE}/admin?tab=hosts`));
    later(sendMail(env, { to: me.email, subject: `[프빗] ${data.name} 입점 신청이 접수됐어요`, text: `${data.manager}님, 신청해 주셔서 감사합니다.\n\n${data.name}의 신청 내용을 확인하고 영업일 기준 2~3일 안에 결과를 알려드릴게요. 진행 상황은 호스트 센터에서 언제든 볼 수 있어요.`, button: { label: "호스트 센터 열기", url: `${SITE}/host/center` } }));
    return json({ ok: true, space: await one(env, await own(env, me, row.id)) });
  }

  if (action === "open") {
    const row = await own(env, me, b.id);
    if (!row) return bad("공간을 찾지 못했어요", 404);
    await q.run(env, "UPDATE host_spaces SET is_open=?, updated=? WHERE id=?", b.on ? 1 : 0, now, row.id);
    return json({ ok: true });
  }

  if (action === "remove") {
    const row = await own(env, me, b.id);
    if (!row) return bad("공간을 찾지 못했어요", 404);
    const w = await q.first(env, "SELECT COUNT(*) n FROM bookings WHERE space_id=? AND host_uid=? AND status IN ('req','ok') AND date>=?", publicId(row), me.id, kst().day);
    if (w.n) return bad(`아직 진행 중인 예약이 ${w.n}건 있어요. 예약을 먼저 정리한 뒤 삭제해 주세요.`);
    await removeSpace(env, row);
    return json({ ok: true });
  }

  /* ---------- 사진 정리 ---------- */
  if (action === "photos/order") {
    const row = await own(env, me, b.space);
    if (!row || !Array.isArray(b.ids)) return bad("공간을 찾지 못했어요", 404);
    const ids = b.ids.slice(0, MAX_PHOTOS).map(String);
    if (ids.length) await env.DB.batch(ids.map((id, i) => env.DB.prepare("UPDATE host_photos SET sort=? WHERE id=? AND space_id=?").bind(i, id, row.id)));
    return json({ ok: true });
  }
  if (action === "photos/remove") {
    const p = await q.first(env, "SELECT p.*, s.status FROM host_photos p JOIN host_spaces s ON s.id=p.space_id WHERE p.id=? AND s.uid=?", String(b.id || ""), me.id);
    if (!p) return bad("사진을 찾지 못했어요", 404);
    if (["live", "review"].includes(p.status)) {
      const c = await q.first(env, "SELECT COUNT(*) n FROM host_photos WHERE space_id=?", p.space_id);
      if (c.n <= 1) return bad("사진이 한 장은 있어야 해요. 새 사진을 먼저 올린 뒤 지워주세요.");
    }
    await q.run(env, "DELETE FROM host_photos WHERE id=?", p.id);
    await delPhoto(env, p.id);
    return json({ ok: true });
  }

  /* ---------- 예약 ---------- */
  if (action === "booking") {
    const bk = await q.first(env, "SELECT * FROM bookings WHERE id=? AND host_uid=?", String(b.id || ""), me.id);
    if (!bk) return bad("예약을 찾지 못했어요", 404);
    const from = { ok: ["req"], cancel: ["req", "ok"], done: ["ok"] }[b.status];
    if (!from) return bad("상태값 오류");
    if (!from.includes(bk.status)) return bad("이미 처리된 예약이에요");
    const reply = cleanText(b.reply, 300);
    await q.run(env, "UPDATE bookings SET status=?, reply=?, updated=? WHERE id=?", b.status, reply || bk.reply, now, bk.id);
    await q.run(env, "UPDATE submissions SET status='done' WHERE id=?", bk.id);
    if (bk.member_id && b.status !== "done") {
      const m = await q.first(env, "SELECT email FROM members WHERE id=?", bk.member_id);
      const yes = b.status === "ok";
      if (m) later(sendMail(env, { to: m.email, subject: `[프빗] ${bk.space_name} 예약이 ${yes ? "확정됐어요" : "어렵게 됐어요"}`, text: `${bk.name}님, ${bk.date} ${bk.start} ${bk.space_name} 예약 요청에 대한 답변이에요.\n\n${yes ? "예약이 확정됐습니다. 결제와 입장 방법은 호스트가 따로 안내드려요." : "아쉽지만 이번에는 예약이 어렵다고 합니다."}${reply ? `\n\n호스트 메시지: ${reply}` : ""}`, button: { label: "내 예약 보기", url: `${SITE}/mypage` } }));
    }
    return json({ ok: true });
  }

  /* ---------- 핫딜 ---------- */
  if (action === "deal") {
    const row = await own(env, me, b.space);
    if (!row || row.status !== "live") return bad("노출 중인 공간만 핫딜을 올릴 수 있어요");
    const original = Math.round(Number(b.original)) || 0, sale = Math.round(Number(b.sale)) || 0;
    if (!isDay(b.from) || !isDay(b.to) || b.from > b.to || b.to < kst().day) return bad("기간을 확인해 주세요");
    if (sale < 1000 || original <= sale) return bad("할인가는 정상가보다 낮아야 해요");
    await q.run(env, "INSERT INTO host_deals (uid, space_id, title, date_from, date_to, cond, original, sale, created) VALUES (?,?,?,?,?,?,?,?,?)",
      me.id, row.id, cleanText(b.title, 40) || "특가", b.from, b.to, cleanText(b.cond, 120), original, sale, now);
    later(notifyAdmin(env, `[프빗] 핫딜 신청 — ${JSON.parse(row.pub || row.data).name}`, `${original}원 → ${sale}원 · ${b.from}~${b.to}\n${SITE}/admin?tab=hosts`));
    return json({ ok: true });
  }
  if (action === "deal/end") {
    await q.run(env, "UPDATE host_deals SET status='ended' WHERE id=? AND uid=?", Number(b.id) || 0, me.id);
    return json({ ok: true });
  }

  /* ---------- 후기 답글 ---------- */
  if (action === "reply") {
    const body = cleanText(b.body, 500);
    const rv = await q.first(env, `SELECT x.id FROM reviews x JOIN host_spaces s ON COALESCE(s.claim, s.id)=x.space_id WHERE x.id=? AND s.uid=? AND s.approved IS NOT NULL`, Number(b.review) || 0, me.id);
    if (!rv) return bad("후기를 찾지 못했어요", 404);
    if (!body) await q.run(env, "DELETE FROM review_replies WHERE review_id=?", rv.id);
    else await q.run(env, "INSERT OR REPLACE INTO review_replies (review_id, uid, body, created) VALUES (?,?,?,?)", rv.id, me.id, body, now);
    return json({ ok: true });
  }

  return bad("알 수 없는 요청", 404);
}
