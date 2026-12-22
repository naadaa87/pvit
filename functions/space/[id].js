/* /space/:id — 승인된 호스트 공간은 빌드 없이 바로 검색·공유 미리보기가 되도록
   제목·설명·대표 사진·본문을 채워서 보낸다. 그 밖의 공간은 미리 만든 페이지를 그대로 준다. */
import { publicSpaces, SITE } from "../_host.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function onRequestGet(ctx) {
  const { env, params, next, request } = ctx;
  const id = String(params.id || "");
  let s = null;
  if (env.DB && /^PVIT-\d{5,}$/.test(id)) {
    try { s = (await publicSpaces(env, id))[0]; } catch (e) { console.error(e); }
  }
  if (!s) return next();
  const shell = await env.ASSETS.fetch(new URL("/app-shell", request.url));
  if (!shell.ok) return next();
  const url = `${SITE}/space/${s.id}`;
  const title = `${s.n} — ${s.s} ${s.g} ${s.kn} | 프빗 PVIT`;
  const desc = `${s.n} — ${s.s} ${s.g}의 ${s.kn}. ${s.cap}, ${s.price}. ${s.desc || ""}`.slice(0, 155);
  const img = s.img ? SITE + s.img : `${SITE}/og-image.png`;
  const ld = {
    "@context": "https://schema.org", "@type": "LocalBusiness", "@id": url + "#place", name: s.n, description: s.desc, url, image: (s.imgs || []).slice(0, 6).map((x) => SITE + x),
    address: { "@type": "PostalAddress", addressRegion: s.s, addressLocality: s.g, streetAddress: s.a, addressCountry: "KR" }, telephone: s.tel, priceRange: s.price, sameAs: [s.home, s.insta].filter(Boolean),
  };
  const head = `<title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="${url}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(desc)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${esc(img)}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="프빗 PVIT">
    <meta name="twitter:card" content="summary_large_image">
    <script type="application/ld+json" data-pvit-jsonld="1">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
  const body = `<main style="max-width:860px;margin:0 auto;padding:24px 16px;font-family:sans-serif">
<h1>${esc(s.n)}</h1><p>${esc(s.s)} ${esc(s.g)} · ${esc(s.kn)} · ${esc(s.cap)} · ${esc(s.price)}</p>
${s.img ? `<img src="${esc(s.img)}" alt="${esc(s.n)} 대표 사진" style="width:100%;max-height:380px;object-fit:cover;border-radius:16px">` : ""}
${String(s.intro || "").split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}
<ul>${[["주소", s.a], ...(s.info || [])].map(([k, v]) => `<li><b>${esc(k)}</b> ${esc(v)}</li>`).join("")}</ul>
${(s.amen || []).length ? `<p>${esc(s.amen.join(" · "))}</p>` : ""}</main>`;
  const html = (await shell.text())
    .replace(/<!--pvit-head-->[\s\S]*?<!--\/pvit-head-->/, () => `<!--pvit-head-->\n    ${head}\n    <!--/pvit-head-->`)
    .replace("<!--pvit-app-->", () => body);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN" } });
}
