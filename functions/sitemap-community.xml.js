/* /sitemap-community.xml — 회원 커뮤니티 글 사이트맵 (D1 에서 실시간 생성) */
import { ensureSchema, q } from "./_db.js";

export async function onRequestGet({ request, env }) {
  const site = new URL(request.url).origin.replace("://www.", "://");
  let rows = [];
  if (env.DB) {
    try {
      await ensureSchema(env);
      rows = await q.all(env, "SELECT id, COALESCE(updated, created) t FROM posts WHERE status='ok' AND length(body) >= 80 ORDER BY id DESC LIMIT 5000");
    } catch { rows = []; }
  }
  const body = rows.map((r) => `  <url><loc>${site}/community/post/${r.id}</loc><lastmod>${new Date(r.t).toISOString().slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>0.5</priority></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
