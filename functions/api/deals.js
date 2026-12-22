/* GET /api/deals — 승인되어 진행 중인 핫딜 */
import { json, q, ensureSchema, kst } from "../_db.js";

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ ok: true, deals: [] });
  await ensureSchema(env);
  const today = kst().day;
  const rows = await q.all(env, `SELECT d.id, COALESCE(s.claim, s.id) space, d.title, d.date_from, d.date_to, d.cond, d.original, d.sale
    FROM host_deals d JOIN host_spaces s ON s.id=d.space_id
    WHERE d.status='live' AND d.date_to>=? AND s.status='live' AND s.is_open=1 ORDER BY d.date_to LIMIT 60`, today);
  return json({ ok: true, deals: rows, today }, 200, { "Cache-Control": "public, max-age=30" });
}
