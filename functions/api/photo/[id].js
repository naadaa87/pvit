/* GET /api/photo/:id        호스트가 올린 사진 (긴 변 1600px)
   GET /api/photo/:id?s=t    목록용 작은 사진 */
import { getPhoto, sniff } from "../../_photo.js";

export async function onRequestGet({ request, env, params, waitUntil }) {
  const id = String(params.id || "");
  if (!/^[a-f0-9]{24}$/.test(id)) return new Response("not found", { status: 404 });
  const small = new URL(request.url).searchParams.get("s") === "t";
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = new Request(new URL(`/api/photo/${id}${small ? "?s=t" : ""}`, request.url));
  const hit = cache && (await cache.match(cacheKey).catch(() => null));
  if (hit) return hit;
  let buf = await getPhoto(env, small ? id + "_t" : id);
  if (!buf && small) buf = await getPhoto(env, id);
  if (!buf) return new Response("not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const res = new Response(buf, { headers: {
    "Content-Type": sniff(buf) || "application/octet-stream",
    "Cache-Control": "public, max-age=2592000, immutable", "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'",
  } });
  if (cache) waitUntil(cache.put(cacheKey, res.clone()).catch(() => {}));
  return res;
}
