/* 사진 저장소 — R2(PHOTOS) → KV(PVIT_KV) → D1 순서로, 연결된 것 하나에 저장한다 */
import { q } from "./_db.js";

export const photoStore = (env) => (env.PHOTOS ? "r2" : env.PVIT_KV ? "kv" : env.DB ? "d1" : null);

/* 파일 내용으로 사진인지 확인 (확장자·Content-Type 은 믿지 않는다) */
export function sniff(buf) {
  const b = new Uint8Array(buf.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export async function putPhoto(env, key, buf) {
  const s = photoStore(env);
  if (s === "r2") return env.PHOTOS.put(`photo/${key}`, buf);
  if (s === "kv") return env.PVIT_KV.put(`photo:${key}`, buf);
  return q.run(env, "INSERT OR REPLACE INTO photo_blobs (k, data) VALUES (?, ?)", key, buf);
}
export async function getPhoto(env, key) {
  if (env.PHOTOS) { const o = await env.PHOTOS.get(`photo/${key}`); if (o) return o.arrayBuffer(); }
  if (env.PVIT_KV) { const v = await env.PVIT_KV.get(`photo:${key}`, { type: "arrayBuffer", cacheTtl: 86400 }); if (v) return v; }
  if (env.DB) { const r = await q.first(env, "SELECT data FROM photo_blobs WHERE k=?", key).catch(() => null); if (r?.data) return new Uint8Array(r.data).buffer; }
  return null;
}
export async function delPhoto(env, id) {
  for (const key of [id, id + "_t"]) {
    if (env.PHOTOS) await env.PHOTOS.delete(`photo/${key}`).catch(() => {});
    if (env.PVIT_KV) await env.PVIT_KV.delete(`photo:${key}`).catch(() => {});
    if (env.DB) await q.run(env, "DELETE FROM photo_blobs WHERE k=?", key).catch(() => {});
  }
}
