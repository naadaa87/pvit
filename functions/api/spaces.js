/* GET /api/spaces — 승인된 호스트 공간 (사이트 목록에 합쳐서 보여준다) */
import { json } from "../_db.js";
import { publicSpaces } from "../_host.js";

export async function onRequestGet({ env }) {
  try {
    return json({ ok: true, spaces: await publicSpaces(env) }, 200, { "Cache-Control": "public, max-age=30" });
  } catch (e) {
    console.error(e);
    return json({ ok: false, spaces: [] });
  }
}
