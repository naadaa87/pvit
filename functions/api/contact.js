import { json, readBody, sanitize, persist } from "../_lib.js";
import { randomHex, sameOrigin, ensureSchema, tooManyFails, recordFail, clientKey } from "../_db.js";

/* POST /api/contact — 광고·제휴 문의, 정보 수정 요청, 핫딜 신청, 관심 등록 등 (type 으로 구분) */
export async function onRequestPost({ request, env, waitUntil }) {
  if (!sameOrigin(request)) return json({ ok: false, error: "잘못된 요청 출처" }, 403);
  const body = await readBody(request);
  if (!body || !body.type) return json({ ok: false, error: "type 누락" }, 400);
  if (env.DB) {
    await ensureSchema(env);
    const key = await clientKey(request, "contact");
    if (await tooManyFails(env, key)) return json({ ok: false, error: "요청이 너무 많아요. 잠시 후 다시 시도해 주세요." }, 429);
    await recordFail(env, key);
  }
  // 접수번호는 서버가 만든다 (다른 접수를 덮어쓰지 못하게)
  const id = `${String(body.type).replace(/[^a-z]/g, "").slice(0, 12) || "etc"}-${Date.now()}-${randomHex(2)}`;
  const { stored } = await persist(env, "contact", id, sanitize(body), waitUntil);
  return json({ ok: true, id, stored });
}
