/* /sitemap-hosts.xml — 승인된 호스트 공간 사이트맵 (실시간) */
import { ensureSchema, q } from "./_db.js";
import { SITE } from "./_host.js";

export async function onRequestGet({ env }) {
  let rows = [];
  if (env.DB) {
    try {
      await ensureSchema(env);
      rows = await q.all(env, "SELECT id, updated FROM host_spaces WHERE status='live' AND is_open=1 AND claim IS NULL ORDER BY approved DESC LIMIT 5000");
    } catch { rows = []; }
  }
  const body = rows.map((r) => `  <url><loc>${SITE}/space/${r.id}</loc><lastmod>${new Date(r.updated).toISOString().slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=1800" },
  });
}
