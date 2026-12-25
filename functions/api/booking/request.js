import { json, readBody, sanitize, persist } from "../../_lib.js";
import { ensureSchema, q, currentMember, sameOrigin, isDay, kst, cleanText, tooManyFails, recordFail, clientKey } from "../../_db.js";
import { award } from "../../_game.js";
import { sendMail } from "../../_mail.js";
import { SITE } from "../../_host.js";

/* POST /api/booking/request — 고객 예약 요청 접수 → 해당 공간 호스트의 호스트 센터로 전달 */
export async function onRequestPost({ request, env, waitUntil }) {
  if (!sameOrigin(request)) return json({ ok: false, error: "잘못된 요청 출처" }, 403);
  const body = await readBody(request);
  if (!body || !body.spaceId || !body.name || !body.phone || !isDay(body.date)) return json({ ok: false, error: "필수 항목을 확인해 주세요" }, 400);
  if (body.date < kst().day) return json({ ok: false, error: "지난 날짜는 예약할 수 없어요" }, 400);
  const id = /^BK-\d{8}-[A-Z0-9]{4,8}$/.test(body.ref || "") ? body.ref : "BK-" + Date.now();
  let m = null, host = null, hostSet = {}, spaceId = cleanText(String(body.spaceId), 40);
  if (env.DB) {
    await ensureSchema(env);
    const key = await clientKey(request, "booking");
    if (await tooManyFails(env, key)) return json({ ok: false, error: "요청이 너무 많아요. 잠시 후 다시 시도해 주세요." }, 429);
    await recordFail(env, key);
    if (await q.first(env, "SELECT 1 x FROM bookings WHERE id=?", id)) return json({ ok: false, error: "이미 접수된 요청이에요" }, 409);
    m = await currentMember(env, request).catch(() => null);
    host = await q.first(env, "SELECT s.uid, s.pub, u.email FROM host_spaces s JOIN members u ON u.id=s.uid WHERE COALESCE(s.claim, s.id)=? AND s.status='live' ORDER BY s.approved DESC LIMIT 1", spaceId);
    try { hostSet = JSON.parse(host?.pub || "{}"); } catch { /* 설정 없음 */ }
    if (hostSet.req === false) return json({ ok: false, error: "이 공간은 프빗 예약 요청을 받지 않아요. 상세 페이지의 전화·카카오톡·예약 페이지로 문의해 주세요." }, 400);
  }
  const { stored } = await persist(env, "booking", id, sanitize(m ? { ...body, memberId: m.id } : body), waitUntil);
  let game = null;
  if (env.DB && stored) {
    const now = Date.now();
    await q.run(env, `INSERT INTO bookings (id, space_id, space_name, host_uid, member_id, name, phone, date, start, hours, people, purpose, memo, status, created, updated)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'req',?,?)`,
      id, spaceId, cleanText(body.spaceName, 80), host?.uid ?? null, m?.id ?? null, cleanText(body.name, 30), cleanText(body.phone, 20), body.date, cleanText(body.start, 5),
      Number(body.hours) || 0, Number(body.people) || 0, cleanText(body.purpose, 30), cleanText(body.memo, 500), now, now);
    if (m) game = await award(env, m.id, "booking", { ref: id }).catch(() => null);
    if (host && hostSet.notify !== false) waitUntil(sendMail(env, { to: host.email, subject: `[프빗] 새 예약 요청 — ${body.date} ${body.start} ${body.people}명`, text: `${body.spaceName}에 예약 요청이 들어왔어요.\n\n일시: ${body.date} ${body.start}부터 ${body.hours}시간\n인원: ${body.people}명 · ${body.purpose || ""}\n고객: ${body.name} · ${body.phone}\n요청사항: ${body.memo || "없음"}\n\n먼저 답한 곳으로 예약이 정해지는 경우가 많아요. 호스트 센터에서 확정하거나 거절해 주세요.`, button: { label: "예약 확인하기", url: `${SITE}/host/center?tab=bookings` } }));
  }
  return json({ ok: true, id, stored, delivered: !!host, game });
}
